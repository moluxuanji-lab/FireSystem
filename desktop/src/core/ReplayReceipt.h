#pragma once

#include <QByteArray>
#include <QJsonObject>
#include <QString>

namespace FireSystem::ReplayReceipt {
constexpr auto suffix = ".fsreceipt";
constexpr int maxBytes = 32 * 1024;
struct Record {
    QJsonObject observation;
    QByteArray fileSha256;
    QString error;
};

QJsonObject observation(const QJsonObject &replay);
QByteArray encode(const QJsonObject &observation);
Record decode(const QByteArray &bytes);
Record read(const QString &path);
QJsonObject compare(const QJsonObject &recorded, const QJsonObject &rerun);
}
