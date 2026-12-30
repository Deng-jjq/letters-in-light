// Prepare the chosen small prints, preserving each whole original and aspect ratio.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const assets = path.join(__dirname, 'public', 'prints');
const inputs = ['shelf','ice','pool','clouds','tulips','talk','ship','bridge','garden','volunteer'];
const ids=[
 "9acc9e51-8efc-4c3e-ac86-f005125443bb",
 "1801008d-5efd-4f06-a089-b1777b1fc6d6",
 "80a40cec-0afb-49b3-bbb4-c951d84a3a46",
 "f689be60-4efb-452b-b5a2-e8f29afabcc2",
 "49be160c-f2e1-40cf-af3d-46b1da5094c6",
 "71c5855f-31f6-41b4-9b50-5bd7c68b7aca",
 "52238a7f-e3ca-4c7f-a0b6-695b7f9ecc85",
 "3658b58f-daea-4a8c-99fe-f0039c41afb7",
 "da1f85aa-edc1-45f8-b25e-b35e4f2bb3cb",
 "ac7e4462-c022-42c1-864a-72ab25a22955"
];
async function prepare(){
  fs.mkdirSync(assets,{recursive:true});
  const manifest={};
  for (const [i,name] of inputs.entries()){
    const file=path.join(assets,name+'.jpg');
    const source=path.join(process.env.TEMP||'', 'codex-clipboard-'+ids[i]+'.jpg');
    if (!fs.existsSync(file)) fs.copyFileSync(source,file,fs.constants.COPYFILE_EXCL);
    const {width,height}=await sharp(file).metadata();
    manifest[name]={width,height};
  }
  fs.writeFileSync(path.join(__dirname,'prints.json'), JSON.stringify(manifest,null,2)+'\n');
  console.table(manifest);
}
prepare().catch(e=>{console.error(e.message);process.exitCode=1});
