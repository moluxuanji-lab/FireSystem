#pragma once

#include <QJsonArray>
#include <QJsonObject>
#include <QString>

namespace FireSystem::InputMigration {
struct Plan {
    QJsonObject project, book;
    QJsonArray impacts;
    QString error;
};
struct Checkpoint {
    QJsonObject before, beforeBook, after, afterBook, selection;
    QString utc, error;
};

Plan plan(const QJsonObject &project, const QJsonObject &book, const QString &input,
          const QString &nextId, const QString &nextPhysical);
QJsonObject checkpoint(const QJsonObject &project, const QJsonObject &book, const Plan &migration,
                       const QString &input, const QString &nextId, const QString &nextPhysical);
QString save(const QString &path, const QJsonObject &document);
Checkpoint read(const QString &path);
bool validToken(const QString &token);
}
