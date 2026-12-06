import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { ApiError } from './errors.js';

const unsupported = () => new ApiError(415,'UNSUPPORTED_ASSET','Choose a valid PNG, JPEG, WebP, WAV, MP3 or Ogg file.');
function format(b) {
  if (b.length>=33 && b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) && b.toString('ascii',12,16)==='IHDR' && b.includes(Buffer.from('IEND'))) {
    return ['image/png',b.readUInt32BE(16),b.readUInt32BE(20)];
  }
  if (b.length>12 && b[0]===255 && b[1]===216) {
    for(let i=2;i+9<b.length;) {
      if(b[i++]!==255) break;
      while(b[i]===255) i++;
      const marker=b[i++];
      if(marker===217 || marker===218 || i+2>b.length) break;
      const length=b.readUInt16BE(i);
      if(length<2 || i+length>b.length) break;
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker) && length>=8) return ['image/jpeg',b.readUInt16BE(i+5),b.readUInt16BE(i+3)];
      i+=length;
    }
  }
  if(b.length>=30 && b.toString('ascii',0,4)==='RIFF' && b.readUInt32LE(4)+8<=b.length) {
    const tag=b.toString('ascii',8,12), chunk=b.toString('ascii',12,16);
    if(tag==='WAVE' && b.includes(Buffer.from('fmt ')) && b.includes(Buffer.from('data'))) return ['audio/wav'];
    if(tag==='WEBP') {
      if(chunk==='VP8X') return ['image/webp',1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
      if(chunk==='VP8 ' && b.subarray(23,26).equals(Buffer.from([157,1,42]))) return ['image/webp',b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
      if(chunk==='VP8L' && b[20]===47) {
        const bits=b.readUInt32LE(21);
        return ['image/webp',(bits&16383)+1,((bits>>>14)&16383)+1];
      }
    }
  }
  if(b.length>=28 && b.toString('ascii',0,4)==='OggS' && b[4]===0 && (b.indexOf('OpusHead')>=0 || b.indexOf('vorbis')>=0)) return ['audio/ogg'];
  let start=0;
  if(b.length>=10 && b.toString('ascii',0,3)==='ID3') {
    if([b[6],b[7],b[8],b[9]].some(v=>v>127)) throw unsupported();
    start=10+(b[6]<<21)+(b[7]<<14)+(b[8]<<7)+b[9];
  }
  if(b.length>start+4 && b[start]===255 && (b[start+1]&224)===224 && (b[start+1]&6)!==0 && (b[start+2]&12)!==12) return ['audio/mpeg'];
  throw unsupported();
}
export function inspectAsset(file) {
  if(!file?.buffer?.length) throw unsupported();
  const [mime,width,height]=format(file.buffer);
  const mimeAliases={'audio/x-wav':'audio/wav','audio/wave':'audio/wav','audio/mp3':'audio/mpeg','image/jpg':'image/jpeg','application/ogg':'audio/ogg'};
  const declared=mimeAliases[file.mimetype] || file.mimetype;
  if(declared!==mime && declared!=='application/octet-stream') throw unsupported();
  if(mime.startsWith('image/') && (!width || !height || width>16384 || height>16384 || width*height>32000000)) {
    throw new ApiError(413,'IMAGE_TOO_LARGE','Image dimensions exceed the 32 megapixel or 16384 pixel edge limit.');
  }
  // eslint-disable-next-line no-control-regex -- Strip control bytes from user-supplied filenames.
  const name=basename(file.originalname.replaceAll('\\','/')).replace(/[\x00-\x1F\x7F]/g,'').trim().slice(0,180);
  if(!name) throw unsupported();
  return {name,mime,width:width ?? null,height:height ?? null,size:file.size ?? file.buffer.length,
    bytes:file.buffer, hash:createHash('sha256').update(file.buffer).digest('hex')};
}
