#pragma once

#include "ProjectHandoff.h"
#include "ReplayReceipt.h"

#include <QFileSystemWatcher>
#include <QObject>
#include <QTimer>
#include <QUrl>
#include <QVariantMap>
#include <array>

namespace FireSystem {
class HandoffReview : public QObject
{
    Q_OBJECT
public:
    explicit HandoffReview(QObject *parent = nullptr);
    QVariantMap state() const;
    void choose(int side, const QUrl &url);
    void clear(int side, bool cancelled = false);
    void compare();
    void selectReplayCase(const QString &id);
    void replay();
    QVariantMap saveReceipt(const QUrl &url);
    void openReceipt(const QUrl &url);
    void clearReceipt();
    void verifyReceipt();
    void reset();
    void recheck();

signals:
    void changed();

private:
    struct Selected {
        QString path, status = QStringLiteral("empty"), error;
        QVariantMap summary;
        QByteArray digest;
    };
    static constexpr int sides = 2;
    std::array<Selected, sides> m_sources;
    QFileSystemWatcher m_watch;
    QTimer m_settle, m_poll;
    QVariantList m_groups;
    QString m_error, m_replayCase;
    QVariantMap m_replay;
    ReplayReceipt::Record m_receipt;
    QString m_receiptPath, m_receiptError;
    QVariantMap m_receiptCheck;
    bool m_compared = false, m_sameId = false;

    void startWatch();
    void clearResult();
    void rejectChanged(Selected &s);
    bool readPair(std::array<ProjectHandoff::Bundle, sides> &snapshots);
    bool stillCurrent();
    bool receiptStillCurrent();
    bool exactReceiptSources(const QJsonObject &observation) const;
    void invalidateReceiptCheck();
};
}
