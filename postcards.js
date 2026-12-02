const seasonCards = {
  names: {spring:'春季', summer:'夏季', autumn:'秋季', winter:'冬季'},
  defaults: [
    {season:'spring',title:'春日来信',image:'assets/scene/field.webp',text:'草地刚刚醒来，风先到了。\n水塔下冒出了今年的第一点绿。\n今天的云，像一封还没拆开的信。'},
    {season:'summer',title:'夏日来信',image:'assets/scene/postcard.webp',text:'蝉声很远，屏幕里的蓝天很近。\n把今天最长的一束光寄给你。\n旧电脑还亮着，我们晚一点再回去。'},
    {season:'autumn',title:'秋日来信',image:'assets/scene/cloudy.webp',text:'风从桥洞穿过去，带走了一片叶子。\n草尖的颜色，比昨天又浅了一点。\n傍晚来得早了，给你留一盏屏幕的光。'},
    {season:'winter',title:'冬日来信',image:'assets/scene/snow.webp',text:'雪把草地的声音调小了一格。\n脚印停在旧电脑旁，屏幕还是暖的。\n寄给你一小片安静，落款是冬天。'}
  ],
  current(date = new Date()) {
    return ['winter','spring','summer','autumn'][Math.floor(((date.getMonth()+1)%12)/3)];
  },
  card(rows, season) {
    return rows?.find(row => row.season === season) || this.defaults.find(row => row.season === season);
  },
  lines(text) {
    return [...new Set(text.split(/\r?\n/).map(line => line.trim()).filter(Boolean))];
  }
};
