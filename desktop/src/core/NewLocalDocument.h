#pragma once

#include <QByteArray>
#include <QString>
#include <functional>

namespace FireSystem::NewLocalDocument {
// Publish a fully written, ordinary local file once. No replace or copy fallback.
QString destination(const QString &path, const QString &suffix, QString *error);
QString publish(const QString &canonicalPath, const QString &suffix, const QByteArray &validated,
                const std::function<QString()> &beforePublish = {});
}
