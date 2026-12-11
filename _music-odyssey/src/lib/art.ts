import type { Era } from '../data';

export function artUrl(file: string) {
  return import.meta.env.BASE_URL + 'art/' + file + '.webp';
}

const descriptions: Record<string, string> = {
  'ancient-medieval': '石台上绘有金色首字母和圣咏谱的中世纪手稿',
  renaissance: '文艺复兴回廊及拱门后远处的风景',
  'seventeenth-century': '绛红帷幕下借烛光演奏的音乐家',
  'eighteenth-century': '浅蓝与象牙色的古典沙龙及古钢琴',
  'nineteenth-century': '远望雾中山谷的人与冷色山林',
  'twentieth-century': '米色纸上相交的朱红、钴蓝与黑色几何图形',
};

export function eraArt(era: Era) {
  return { src: artUrl(era.id), alt: descriptions[era.id] ?? '' };
}
