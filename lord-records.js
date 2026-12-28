// Gzips Demon Lord records before they go into IndexedDB (about 19x smaller in testing).
// Records saved before this file existed are plain objects and still load.
(function(root){
 async function pack(record){
  if(!record||record.lordGzip||typeof CompressionStream!=="function")return record;
  const stream=new Blob([JSON.stringify(record)]).stream().pipeThrough(new CompressionStream("gzip"));
  return {lordGzip:new Uint8Array(await new Response(stream).arrayBuffer())};
 }
 async function unpack(value){
  if(!value?.lordGzip)return value;
  const stream=new Blob([value.lordGzip]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(stream).text());
 }
 root.LordRecords={pack,unpack};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.LordRecords;
})(typeof self!=="undefined"?self:globalThis);
