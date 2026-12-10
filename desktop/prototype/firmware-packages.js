// Signed, non-executable prototype fixtures. The fixture signing key is independent of production keys.
const firmwareFixtureKey={"kty":"EC","x":"w7WqNSW7xF4Je9qb_lnpHUu8K3tpQ5xhRAGFDVCWUJA","y":"ekwbZnrfFUNeJiOFnPwyT2aKvBBuwYc1gZEY3hYastc","crv":"P-256"};
const firmwarePackages={
  release:{"version":"2.0.1","size":336,"signature":"8MlxTjP+P8O8SDwEPgQF5BK1FwVWwA26HED/sOGl7tbbf9FlqGf5jFzW1GV2tE2T0U064LB/zEDK/nj49xmw7w=="},
  next:{"version":"2.1.0","size":352,"signature":"gI3SS3FvNiz6vvklMPyHqogf7/07efcYjnLjaEv2RlUAeJYPZHuspqOAQNfGenbJbz+vT5V/qnVH3cnDiRz/NQ=="},
  baseline:{"version":"2.0.0","size":328,"signature":"YbTZxtCpHcwnPNrFjUp3ZLkgGUF7OLUPGjNTX3y4IfM0daPwPtqkiiJS1+QqsdQ28q9ONF61DyLdtX7DofAJnA=="},
  oversized:{"version":"2.2.0","size":416,"signature":"VGfyKx+658WL7DZuQSzY+lt/SKmbW1PBqw3IjFDGDop3/gfSF1UGejJBkQfgAsn5b4Xgl3Nm/d3GSd6HV0PTJw=="},
  invalid:{"version":"2.1.1","size":350,"signature":"upJzxURE6cYpBOrLfG5XAdFTLvDiCNWs2Exq7teMA9xhYR9r3mtj4DsM9fPgcYY+khLcIMoB3BVHJUximsQM4w=="},
};
const firmwareChecks=new Map();
const firmwareSignatureAlgorithm='ECDSA-P256 / SHA-256';

async function inspectFirmwarePackages(){
  const results=await Promise.all(Object.entries(firmwarePackages).map(async ([id,pkg])=>{
    try{
      const key=await crypto.subtle.importKey('jwk',firmwareFixtureKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
      const file=new Uint8Array(pkg.size*1024);
      const image=file.subarray(0,-64);
      image.set(new TextEncoder().encode('FireSystem review fixture\nKZB-F407\n'+pkg.version+'\n'));
      const signature=Uint8Array.from(atob(pkg.signature),char=>char.charCodeAt(0));
      file.set(signature,image.length);
      const [verified,fileHash,imageHash]=await Promise.all([
        crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,image),
        firmwareDigest(file),
        firmwareDigest(image)
      ]);
      return [id,{status:verified?'valid':'invalid',fileHash,imageHash}];
    }catch{return [id,{status:'unavailable'}];}
  }));
  for(const [id,result] of results)firmwareChecks.set(id,result);
}
async function firmwareDigest(bytes){
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
}
