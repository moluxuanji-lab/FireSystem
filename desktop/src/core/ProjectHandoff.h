#pragma once

#include <QByteArray>
#include <QJsonObject>
#include <QString>
#include <functional>

namespace FireSystem::ProjectHandoff {
constexpr int maxBytes = 768 * 1024;

struct Bundle {
    QJsonObject project;
    QJsonObject book;
    QByteArray fileSha256;
    QString error;
};

QJsonObject scope(const QJsonObject &project);
QString checkScenarios(const QJsonObject &project, const QJsonObject &book);
QJsonObject encode(const QJsonObject &project, const QJsonObject &book);
Bundle decode(const QByteArray &bytes);
Bundle read(const QString &path);
QString write(const QString &path, const QJsonObject &document);
QJsonObject copyDocument(const Bundle &source, const QString &id, const QString &name, QString *error);
QString newDestination(const QString &path, QString *error);
QString writeNew(const QString &canonicalPath, const QJsonObject &document,
                 const std::function<QString()> &beforePublish = {});
}
