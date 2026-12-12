import { useState } from 'react';
import { readRow, writeRow, useAccount } from '../lib/account';
import { validate, published } from '../data/import';
import type { Pack } from '../data/model';
export function CloudDraft({ draft, stage }: { draft: Pack; stage: (pack: Pack) => void }) {
  const { user, admin } = useAccount();
  const [revision, remember] = useState<number>();
  const [msg, set] = useState('');
  if (!user || !admin) return null;
  const uid = user.id;
  async function run(save: boolean) {
    try {
      if (save) {
        const result = await writeRow(uid, 'drafts', draft, revision);
        remember(result.revision);
        set('已保存 v' + result.revision);
      } else {
        const row = await readRow(uid, 'drafts');
        if (!row) {
          set('尚无草稿。');
          return;
        }
        stage(validate(row.payload, published));
        remember(row.revision);
        set('已读取 v' + row.revision + '，请检查差异再合并。');
      }
    } catch {
      set('操作失败。请核对权限和网络，已有草稿需先读取最新版本。');
    }
  }
  return (
    <div className="controls">
      <button className="button" onClick={() => void run(false)}>
        读取我的云端草稿
      </button>
      <button
        className="button button-outline"
        onClick={() => {
          if (confirm('用当前工作区保存云端草稿？')) void run(true);
        }}
      >
        保存到云端
      </button>
      <small role="status">{msg}</small>
    </div>
  );
}
