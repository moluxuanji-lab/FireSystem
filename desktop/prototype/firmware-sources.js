const firmwareDefaultRepository='offline-demo/FireSystem';
const firmwareRepositoryStore='firmwareGitHubRepository';
const firmwareFileLimit=8*1024*1024;
// Public development sample anchor. The VID/CID below are intentionally synthetic and cannot approve deployment.
const firmwareDevelopmentPublicKey='MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEw7WqNSW7xF4Je9qb/lnpHUu8K3tpQ5xhRAGFDVCWUJB6TBtmet8VQ14mI4Wc/DJPZoq8EG7BhzWBkRjeFhqy1w==';
const firmwareVendorId='00000000000000000000000000000001';
const firmwareClassId='00000000000000000000000000000002';
const toFirmwareHex=bytes=>Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
const base64FirmwareBytes=value=>Uint8Array.from(atob(value),char=>char.charCodeAt(0));

function decodeFirmwareHex(text){
  const records=[];
  let addressBase=0,finished=false,min=Infinity,max=0;
  for(const raw of text.split(/\r?\n/)){
    const line=raw.trim();
    if(!line)continue;
    if(finished||!/^:(?:[0-9a-f]{2}){5,260}$/i.test(line))throw Error('HEX 文件格式或校验和有误。');
    const bytes=Uint8Array.from(line.slice(1).match(/../g),value=>parseInt(value,16));
    const [length,hi,lo,type]=bytes;
    const address=hi*256+lo;
    if(bytes.length!==length+5||bytes.reduce((sum,value)=>sum+value,0)%256!==0)throw Error('HEX 文件格式或校验和有误。');
    const data=bytes.subarray(4,-1);
    if(type===0&&length){
      const start=addressBase+address,end=start+length;
      if(end>0x100000000)throw Error('HEX 文件地址超出范围。');
      min=Math.min(min,start);max=Math.max(max,end);
      if(max-min>firmwareFileLimit)throw Error('HEX 文件地址超出范围。');
      records.push({start,data});
    }else if(type===1&&address===0&&length===0)finished=true;
    else if((type===2||type===4)&&address===0&&length===2)addressBase=(data[0]*256+data[1])*(type===2?16:65536);
    else if((type!==3&&type!==5)||address!==0||length!==4)throw Error('HEX 文件格式或校验和有误。');
  }
  if(!finished||!records.length)throw Error('HEX 文件格式或校验和有误。');
  const image=new Uint8Array(max-min).fill(0xff);
  let previousEnd=min;
  for(const {start,data} of records.sort((a,b)=>a.start-b.start)){
    if(start<previousEnd)throw Error('HEX 文件地址重叠。');
    image.set(data,start-min);previousEnd=start+data.length;
  }
  return image;
}
function firmwareTlvs(bytes,view,start,magic){
  if(start+4>bytes.length||view.getUint16(start,true)!==magic)throw Error('固件镜像格式无效。');
  const end=start+view.getUint16(start+2,true),entries=new Map();
  if(end<start+4||end>bytes.length)throw Error('固件镜像格式无效。');
  for(let pos=start+4;pos<end;){
    if(pos+4>end)throw Error('固件镜像格式无效。');
    const tag=view.getUint16(pos,true),next=pos+4+view.getUint16(pos+2,true);
    if(next>end||entries.has(tag))throw Error('固件镜像格式无效。');
    entries.set(tag,bytes.subarray(pos+4,next));pos=next;
  }
  return {end,entries};
}
function firmwareP256Signature(der){
  if(der[0]!==0x30||der[1]!==der.length-2||der.length>72)throw Error('固件签名格式无效。');
  const raw=new Uint8Array(64);
  let pos=2;
  for(const offset of [0,32]){
    if(der[pos++]!==2)throw Error('固件签名格式无效。');
    const size=der[pos++],number=der.subarray(pos,pos+size);
    if(!size||size>33||number.length!==size||(number[0]&128))throw Error('固件签名格式无效。');
    const value=number[0]===0?number.subarray(1):number;
    if(!value.length||value.length>32)throw Error('固件签名格式无效。');
    raw.set(value,offset+32-value.length);pos+=size;
  }
  if(pos!==der.length)throw Error('固件签名格式无效。');
  return raw;
}
async function inspectImportedFirmware(name,original){
  if(!/\.(bin|hex)$/i.test(name))throw Error('请选择 .bin 或 .hex 文件。');
  if(!original.byteLength||original.byteLength>firmwareFileLimit)throw Error('请选择 8 MiB 以内的固件文件。');
  const isHex=/\.hex$/i.test(name);
  const bytes=isHex?decodeFirmwareHex(new TextDecoder().decode(original)):original;
  const fileHash=await firmwareDigest(original);
  const pkg={name,source:'local',version:'',size:bytes.length/1024,board:'',algorithm:'',
    verification:{status:'unsigned',fileHash}};
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length<32||view.getUint32(0,true)!==0x96f3b83d)return pkg;
  const headerSize=view.getUint16(8,true),protectedSize=view.getUint16(10,true);
  const protectedStart=headerSize+view.getUint32(12,true),payloadEnd=protectedStart+protectedSize;
  if(headerSize<32||payloadEnd>bytes.length||view.getUint32(16,true)!==0)throw Error('固件镜像格式无效。');
  pkg.version=[bytes[20],bytes[21],view.getUint16(22,true)].join('.');
  const protectedEntries=protectedSize?firmwareTlvs(bytes,view,protectedStart,0x6908):null;
  if(protectedEntries&&protectedEntries.end!==payloadEnd)throw Error('固件镜像格式无效。');
  const {entries}=firmwareTlvs(bytes,view,payloadEnd,0x6907);
  const digest=entries.get(0x10),signature=entries.get(0x22);
  if(!digest||!signature)return pkg;
  pkg.algorithm=firmwareSignatureAlgorithm;
  const image=bytes.subarray(0,payloadEnd),imageHash=await firmwareDigest(image);
  pkg.verification={status:'invalid',fileHash,imageHash};
  if(imageHash!==toFirmwareHex(digest))return pkg;
  const board=protectedEntries?.entries;
  const matchesBoard=board?.has(0x74)&&board?.has(0x75)&&
    toFirmwareHex(board.get(0x74))===firmwareVendorId&&toFirmwareHex(board.get(0x75))===firmwareClassId;
  const key=await crypto.subtle.importKey('spki',base64FirmwareBytes(firmwareDevelopmentPublicKey),
    {name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,firmwareP256Signature(signature),image);
  if(valid){
    pkg.board=matchesBoard?'KZB-F407':'';
    pkg.verification.status=matchesBoard?'valid':'wrongBoard';
  }
  return pkg;
}

function normalizeFirmwareRepository(value){
  const input=typeof value==='string'?value.trim().replace(/\/+$/,''):'';
  const match=input.match(/^(?:https:\/\/github\.com\/)?([a-z\d](?:[a-z\d-]{0,38})\/[a-z\d_.-]{1,100})(?:\/releases)?$/i);
  if(!match||match[1].split('/')[1].startsWith('.'))return '';
  return match[1].replace(/\.git$/i,'');
}
function firmwareRepository(){return normalizeFirmwareRepository(readStore(firmwareRepositoryStore,''))||firmwareDefaultRepository;}
function firmwareReleaseAssets(rows,repo){
  const pathPrefix='/'+repo.toLowerCase()+'/releases/download/';
  if(!Array.isArray(rows))throw Error('GitHub 返回的发布列表无效。');
  return rows.filter(row=>row&&typeof row.tag_name==='string'&&!row.draft).map(row=>({
    tag:row.tag_name,
    assets:(Array.isArray(row.assets)?row.assets:[]).filter(asset=>{
      if(!asset||typeof asset.name!=='string'||!/\.(bin|hex)$/i.test(asset.name))return false;
      try{
        const url=new URL(asset.browser_download_url);
        return url.origin==='https://github.com'&&!url.username&&!url.password&&url.pathname.toLowerCase().startsWith(pathPrefix);
      }catch{return false;}
    }).map(asset=>({name:asset.name,url:asset.browser_download_url,digest:asset.digest}))
  })).filter(row=>row.assets.length);
}

let firmwareImported=null;
let firmwareFileStatus='';
let firmwareFileRequest=0;
let firmwarePickerTicket=null;
let firmwareCatalog={repo:'',rows:[],release:0,asset:0,error:'',loading:false};
const firmwareSourceTypes={local:'本地文件',github:'GitHub 发布',sample:'验签样例'};
const firmwareReading='正在读取固件文件…';
const firmwareDownloading='正在下载并校验固件…';
function firmwareSource(){return state.tab.firmwareSource||'local';}
function firmwareSampleId(){return firmwareSource()==='sample'?state.tab.firmwarePackage||'':'';}
function selectedFirmwarePackage(){
  if(firmwareSource()==='sample')return firmwarePackages[firmwareSampleId()];
  return firmwareImported?.source===firmwareSource()?firmwareImported:null;
}
function firmwareCatalogAsset(){return firmwareCatalog.rows[firmwareCatalog.release]?.assets[firmwareCatalog.asset];}
function firmwareAssetDigest(asset){return /^sha256:[a-f\d]{64}$/i.test(asset?.digest)?asset.digest:'';}
function firmwareAssetEndpoint(){
  const path='/prototype/firmware-asset';
  return location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)&&
    document.querySelector('meta[name="firmware-asset-api"]')?.content===path?path:'';
}
function firmwareFileBusy(){return [firmwareReading,firmwareDownloading].includes(firmwareFileStatus);}
function refreshFirmwareSource(){if(state.page==='upgrade')render();}

function switchFirmwareSource(source){
  if(!Object.hasOwn(firmwareSourceTypes,source))return;
  if(source!==firmwareSource()){
    firmwareFileRequest++;firmwareFileStatus='';
    state.tab.firmwareSource=source;
  }
  if(source==='github'&&firmwareCatalog.repo!==firmwareRepository())void loadFirmwareCatalog();
  else refreshFirmwareSource();
}
async function loadFirmwareCatalog(){
  resetGitHubFirmwareSelection();
  firmwareCatalog={repo:firmwareRepository(),rows:[],release:0,asset:0,
    error:'离线原型不查询 GitHub。这里可查看验签样例；正式验证请用上位机。',loading:false};
  refreshFirmwareSource();
}
function resetGitHubFirmwareSelection(){
  firmwareFileRequest++;
  firmwareFileStatus='';
  if(firmwareImported?.source==='github')firmwareImported=null;
}
async function loadFirmwareFile(name,source,read,expectedDigest='',loading=firmwareReading){
  const request=++firmwareFileRequest;
  firmwareImported=null;
  firmwareFileStatus=loading;
  refreshFirmwareSource();
  try{
    const pkg=await inspectImportedFirmware(name,await read());
    if(expectedDigest&&expectedDigest.toLowerCase()!=='sha256:'+pkg.verification.fileHash)throw Error('固件的 SHA-256 与 GitHub 发布记录不一致。');
    if(request!==firmwareFileRequest)return;
    firmwareImported={...pkg,source};
    firmwareFileStatus='';
  }catch(error){
    if(request!==firmwareFileRequest)return;
    firmwareFileStatus=error.message;
  }
  refreshFirmwareSource();
}
function downloadGitHubFirmware(){
  firmwareFileStatus='离线原型不下载固件。';
  refreshFirmwareSource();
}
function openFirmwareFilePicker(source){
  if(!permitted('update')||firmwareFileBusy())return;
  const asset=source==='github'?firmwareCatalogAsset():null;
  if(source==='github'&&(!asset||firmwareCatalog.repo!==firmwareRepository()))return;
  firmwarePickerTicket=asset?{repo:firmwareCatalog.repo,asset}:null;
  document.querySelector('#firmware-local-file').click();
}
function selectLocalFirmware(file){
  const ticket=firmwarePickerTicket;
  firmwarePickerTicket=null;
  if(!file||!permitted('update'))return;
  const source=ticket?'github':'local';
  if(ticket&&(ticket.repo!==firmwareRepository()||ticket.asset!==firmwareCatalogAsset()))return;
  state.tab.firmwareSource=source;
  const asset=ticket?.asset;
  const digest=firmwareAssetDigest(asset);
  return loadFirmwareFile(file.name,source,async()=>{
    if(file.size>firmwareFileLimit)throw Error('请选择 8 MiB 以内的固件文件。');
    if(asset&&!digest&&file.name!==asset.name)throw Error('请选择所选版本的固件附件。');
    return new Uint8Array(await file.arrayBuffer());
  },digest);
}
