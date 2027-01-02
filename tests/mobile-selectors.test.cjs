"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const dev=fs.readFileSync(path.join(__dirname,"..","dev.html"),"utf8");
test("Breeding Chamber and Monster Den selectors preserve independent mobile selections",()=>{
  for(const name of ["breedingUnitSelectedId","breedingChamberSelectedId","housingUnitSelectedId","breedingDenSelectedId"])
    assert.match(dev,new RegExp(name+"="));
  for(const id of ["breedingUnitSelect","breedingChamberSelect","housingUnitSelect","breedingDenSelect"])
    assert.match(dev,new RegExp("bindSelection\\('"+id+"'"));
  assert.match(dev,/const breedingUnitOptions=units\.map\(u=>option\(u\.id,unitLabel\(u\),breedingUnitSelectedId\)\)/);
  assert.match(dev,/const housingUnitOptions=units\.map\(u=>option\(u\.id,unitLabel\(u\),housingUnitSelectedId\)\)/);
  assert.match(dev,/assignToBreedingChamber\(state,\$\('breedingUnitSelect'\)\?\.value\|\|breedingUnitSelectedId/);
  assert.match(dev,/assignCreatureHousing\(state,\$\('housingUnitSelect'\)\?\.value\|\|housingUnitSelectedId/);
});
test("the second hybrid parent and second training unit retain their own selected values",()=>{
  for(const name of ["hybridMotherSelectedValue","hybridFatherSelectedValue","trainingFirstUnitSelectedId","trainingSecondUnitSelectedId"])
    assert.match(dev,new RegExp(name+"="));
  for(const id of ["hybridMotherSelect","hybridFatherSelect","unitTrainingFirst","unitTrainingSecond"])
    assert.match(dev,new RegExp("bindSelection\\('"+id+"'"));
  assert.match(dev,/parentSelect\('hybridFatherSelect',hybridFatherSelectedValue\)/);
  assert.match(dev,/memberOption\(entry,trainingSecondUnitSelectedId\)/);
  assert.match(dev,/assignUnitTraining\(state,\$\('unitTrainingFirst'\)\?\.value\|\|trainingFirstUnitSelectedId,\$\('unitTrainingSecond'\)\?\.value\|\|trainingSecondUnitSelectedId\)/);
  assert.match(dev,/startHybridGestation\(state,parse\(\$\('hybridMotherSelect'\)\?\.value\|\|hybridMotherSelectedValue\),parse\(\$\('hybridFatherSelect'\)\?\.value\|\|hybridFatherSelectedValue\)/);
});
test("native selects have touch-friendly target size and interaction styling",()=>{
  assert.match(dev,/select\{min-height:44px;max-width:100%;touch-action:manipulation;pointer-events:auto\}/);
});
