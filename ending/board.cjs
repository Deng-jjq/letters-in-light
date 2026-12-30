// Contact sheet for the proposed cut. It is never loaded by the website.
const fs = require('node:fs');
const path = require('node:path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const base = path.resolve(__dirname, '..');
const out = path.join(base, 'output', 'ending');
const panel = 960, h = 600, margin = 78, gutter = 44;
const top = 240, step = h + 151, width = 2*margin + panel*2 + gutter, height = top + 3*step + 32;
const sheets = [
  ['window', '窗边',   '0%',      '原来的回望完整走完。窗纱还在动，等下一次滚动。'],
  ['approach','移焦', '20%',     '视线顺着两片花瓣落到手账上，「光」字逐渐清晰。'],
  ['peel',   '拆信',   '36%',     '封口沿折痕抬起，圆印和金边一起翻过去。'],
  ['peek',   '露出',   '58%',     '相纸袋滑出一截。窗影落在深色纸面上。'],
  ['pull',   '抽出',   '78%',     '相机转到正上方，袖口那张相片先升到位。'],
  ['sleeve', '接入片尾', '90–100%', '袋口对齐页面分隔线。相片留在原位，标题浮现。']
];
const ink = '#362923', rose = '#995c51', line = '#cdb6a6', body = '#624b40';
const c = createCanvas(width, height), g = c.getContext('2d');
const register = (file, name) => {
  const f = path.join(process.env.WINDIR || 'C:/Windows', 'Fonts', file);
  if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, name);
};
register('STZHONGS.TTF','Title');
register('msyh.ttc','Caption');
register('georgiai.ttf','Folio');
function type(text,x,y,sz,font,color=ink,align='left',max=width) {
  g.font = sz+'px "'+font+'"';
  g.fillStyle=color;
  g.textAlign=align;
  g.fillText(text,x,y,max);
}
function rule(x,y,w) {
  g.fillStyle=line;
  g.fillRect(x,y,w,1.6);
}
async function compose() {
  fs.mkdirSync(out,{recursive:true});
  fs.copyFileSync(path.join(base,'working/boards/H11.jpg'),path.join(out,'ending-window.jpg'));
  g.fillStyle='#f8f3ed'; g.fillRect(0,0,width,height);
  type('光 影 来 信     /     尾 声 分 镜',margin,80,26,'Caption',rose);
  type('Letters in Light     /     Postscript',width-margin,80,28,'Folio',rose,'right');
  rule(margin,106,width-margin*2);
  type('信封里的几张相片',margin,194,67,'Title');
  type('从三维手账到二维相纸   ·   滚动进度示意',width-margin,187,27,'Caption',body,'right');
  for (const [i,[file,title,progress,caption]] of sheets.entries()) {
    const x = margin+(i%2)*(panel+gutter), y = top+Math.floor(i/2)*step;
    const im = await loadImage(path.join(out,'ending-'+file+'.jpg'));
    const f = Math.max(panel/im.width,h/im.height);
    g.drawImage(im,(im.width-panel/f)/2,(im.height-h/f)/2,panel/f,h/f,x,y,panel,h);
    type('0'+(i+1), x,y+h+54,34,'Folio',rose);
    type(title, x+77,y+h+55,34,'Title');
    type(progress, x+panel,y+h+53,30,'Folio',rose,'right');
    type(caption, x,y+h+103,29,'Caption',body,'left',panel-6);
    rule(x,y+h+130,panel);
  }
  fs.writeFileSync(path.join(out,'Ending-Storyboard.jpg'), c.toBuffer('image/jpeg',96));
  console.log('Ending-Storyboard.jpg',width,height);
}
compose().catch(e=>{console.error(e);process.exitCode=1});
