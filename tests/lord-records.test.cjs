const test=require("node:test"),assert=require("node:assert");
const records=require("../lord-records.js");
test("Lord records round-trip through gzip and old plain records still load",async()=>{
 const lord={id:"L1",armies:{stacks:Array(200).fill({name:"Goblin",hp:10})}};
 const packed=await records.pack(lord);
 assert.ok(packed.lordGzip.length<JSON.stringify(lord).length/5);
 assert.deepStrictEqual(await records.unpack(packed),lord);
 assert.strictEqual(await records.unpack(lord),lord);
});
