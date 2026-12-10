#include "NewLocalDocument.h"

#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QScopeGuard>
#include <QTemporaryFile>
#ifdef Q_OS_WIN
#include <qt_windows.h>
#else
#include <unistd.h>
#endif

namespace FireSystem::NewLocalDocument {
QString destination(const QString &path, const QString &suffix, QString *error)
{
    error->clear();
    if (path.isEmpty() || path.contains(QChar::Null) || !QDir::isAbsolutePath(path) ||
        QDir::cleanPath(path) != path || path.startsWith("//")) {
        *error = QStringLiteral("请选择普通本地目录中的新 %1 文件").arg(suffix);
        return {};
    }
    const QFileInfo selected(path);
    const auto fileName = selected.fileName();
    if (fileName.size() <= suffix.size() || !fileName.endsWith(suffix, Qt::CaseInsensitive) ||
        fileName.contains(':') || fileName.contains(QChar::Null)) {
        *error = QStringLiteral("另存路径必须是新的 %1 文件名").arg(suffix);
        return {};
    }
    const QFileInfo folder(selected.absolutePath());
    const auto canonical = folder.canonicalFilePath();
    if (!folder.isNativePath() || !folder.isDir() || folder.isSymLink() || folder.isJunction() || canonical.isEmpty()) {
        *error = QStringLiteral("目标目录不存在或是链接，请选择普通目录");
        return {};
    }
    const auto target = QDir(canonical).filePath(fileName);
    const QFileInfo targetInfo(target);
    if (targetInfo.exists() || targetInfo.isSymLink() || targetInfo.isJunction()) {
        *error = QStringLiteral("目标已存在，不能覆盖，请换一个新文件名");
        return {};
    }
    return target;
}

QString publish(const QString &canonicalPath, const QString &suffix, const QByteArray &bytes,
                 const std::function<QString()> &beforePublish)
{
    QString reason;
    const auto path = destination(canonicalPath, suffix, &reason);
    if (path.isEmpty()) return reason;
    if (path != canonicalPath) return QStringLiteral("目标目录已变化，请重新选择");

    QString stagingPath;
    const auto cleanupStage = qScopeGuard([&stagingPath] {
        if (!stagingPath.isEmpty()) QFile::remove(stagingPath);
    });
    {
        QTemporaryFile staged(QFileInfo(path).absolutePath() + "/.firesystem-copy-XXXXXX");
        if (!staged.open() || staged.write(bytes) != bytes.size() || !staged.flush())
            return QStringLiteral("不能写入目标目录，未创建新文件");
        const auto materialized = staged.fileName();
        if (materialized.isEmpty()) return QStringLiteral("目标文件系统不能安全创建新文件");
#ifndef Q_OS_WIN
        if (::fsync(staged.handle()) != 0) return QStringLiteral("不能安全写入新文件；未覆盖任何文件");
#endif
        stagingPath = materialized;
        // QTemporaryFile::close() keeps its native handle; only ending the
        // writer's lifetime releases it before a Windows no-replace rename.
        staged.setAutoRemove(false);
    }
    if (beforePublish) {
        const auto denied = beforePublish();
        if (!denied.isEmpty()) return denied;
    }
    const auto finalPath = destination(path, suffix, &reason);
    if (finalPath.isEmpty()) return reason;
    if (finalPath != path) return QStringLiteral("目标目录已变化，请重新选择");

    // Publish fully written bytes in one no-clobber filesystem operation.
    // Do not use QFile::rename's copy fallback or QSaveFile's replacement.
#ifdef Q_OS_WIN
    const auto src = QDir::toNativeSeparators(stagingPath), dst = QDir::toNativeSeparators(path);
    const bool committed = MoveFileExW(reinterpret_cast<LPCWSTR>(src.utf16()),
                                       reinterpret_cast<LPCWSTR>(dst.utf16()), MOVEFILE_WRITE_THROUGH) != 0;
    if (committed) stagingPath.clear(); // Native move already removed the staging name.
    const auto moveError = committed ? ERROR_SUCCESS : GetLastError();
#else
    const bool committed = ::link(QFile::encodeName(stagingPath).constData(), QFile::encodeName(path).constData()) == 0;
#endif
    if (committed) return {};
    const QFileInfo collision(path);
    if (collision.exists() || collision.isSymLink())
        return QStringLiteral("目标已存在，不能覆盖，请换一个新文件名");
#ifdef Q_OS_WIN
    return QStringLiteral("不能安全写入新文件；未覆盖任何文件（Windows 错误 %1）").arg(moveError);
#else
    return QStringLiteral("不能安全写入新文件；未覆盖任何文件");
#endif
}
} // namespace FireSystem::NewLocalDocument
