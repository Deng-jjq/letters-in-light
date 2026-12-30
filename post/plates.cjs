// Exported from the actual opening page by npm run plates. This keeps the
// Chinese glyphs and title baseline identical on the web and in the films.
const {loadImage}=require('@napi-rs/canvas');
async function heading(w=1920,h=1080){
 const file='motion/'+(h>w?'portrait':'landscape')+'-title.png';
 const title=await loadImage(file);
 if(title.width!==w||title.height!==h)throw Error('Incorrect frame size, regenerate '+file+' using npm run plates');
 return title;
}
module.exports={heading};
