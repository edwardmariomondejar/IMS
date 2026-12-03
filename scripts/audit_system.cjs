const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../data/db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

console.log('=== IMS DATABASE INTEGRITY AUDIT ===');
console.log('Total Tables in db.json:');
for (const key of Object.keys(db)) {
  if (Array.isArray(db[key])) {
    console.log(`- ${key}: ${db[key].length} records`);
  } else if (typeof db[key] === 'object' && db[key] !== null) {
    console.log(`- ${key}: object with keys [${Object.keys(db[key]).join(', ')}]`);
  } else {
    console.log(`- ${key}: ${typeof db[key]}`);
  }
}

// 1. Audit Users & Municipality Assignments
console.log('\n--- 1. USERS & MUNICIPALITY ASSIGNMENT AUDIT ---');
const ohdoUsers = (db.users || []).filter(u => u.role === 'OHDOS');
console.log(`Found ${ohdoUsers.length} OHDOS accounts:`);
const validMunicipalities = new Set((db.municipalities || []).map(m => (m.municipalityName || m.name || '').toLowerCase()));
for (const u of ohdoUsers) {
  const assigned = u.assignedMunicipality;
  const valid = assigned && (validMunicipalities.has(assigned.toLowerCase()) || (db.ohdosLocations || []).some(l => l.municipality.toLowerCase() === assigned.toLowerCase()));
  console.log(`- User: ${u.username} (${u.fullName}) | Role: ${u.role} | Assigned: "${assigned || ''}" | Valid: ${valid ? 'YES' : 'NO'}`);
}

// 2. Audit Registered OFWs & Foreign Key Relationships
console.log('\n--- 2. OFWS & RELATIONSHIPS AUDIT ---');
const ofws = db.ofwRecords || [];
console.log(`Total OFWs: ${ofws.length}`);
const ofwIds = new Set(ofws.map(o => o.id));
const ofwRefNos = new Set(ofws.map(o => o.referenceNumber).filter(Boolean));

// Check Referrals
const referrals = db.referrals || [];
console.log(`\nReferrals (${referrals.length}):`);
let brokenReferralOfws = 0;
let brokenReferralPrograms = 0;
const programIds = new Set((db.programs || []).map(p => p.id));
const programAcronyms = new Set((db.programs || []).map(p => p.acronym));

for (const r of referrals) {
  const ofwMatch = (r.ofwId && ofwIds.has(r.ofwId)) || (r.referenceNumber && ofwRefNos.has(r.referenceNumber)) || r.ofwName;
  if (!ofwMatch) brokenReferralOfws++;
  const progMatch = (r.programId && programIds.has(r.programId)) || (r.program && programAcronyms.has(r.program));
  if (!progMatch) brokenReferralPrograms++;
}
console.log(`- Referrals with missing/broken OFW linkage: ${brokenReferralOfws}`);
console.log(`- Referrals with missing/broken Program linkage: ${brokenReferralPrograms}`);

// Check Endorsements
const endorsements = db.endorsements || [];
console.log(`\nEndorsements (${endorsements.length}):`);
let brokenEndorsementOfws = 0;
let brokenEndorsementAgencies = 0;
const agencyIds = new Set((db.agencies || []).map(a => a.id));
const agencyAcronyms = new Set((db.agencies || []).map(a => a.acronym));

for (const e of endorsements) {
  const ofwMatch = (e.ofwId && ofwIds.has(e.ofwId)) || (e.referenceNumber && ofwRefNos.has(e.referenceNumber)) || e.ofwName;
  if (!ofwMatch) brokenEndorsementOfws++;
  const agMatch = (e.agencyId && agencyIds.has(e.agencyId)) || (e.agencyAcronym && agencyAcronyms.has(e.agencyAcronym));
  if (!agMatch) brokenEndorsementAgencies++;
}
console.log(`- Endorsements with missing/broken OFW linkage: ${brokenEndorsementOfws}`);
console.log(`- Endorsements with missing/broken Agency linkage: ${brokenEndorsementAgencies}`);

// Check OFW Assistance Records
const ofwAssistance = db.ofwAssistance || [];
console.log(`\nOFW Assistance Records (${ofwAssistance.length}):`);
let brokenAssistanceOfws = 0;
for (const a of ofwAssistance) {
  const ofwMatch = (a.ofwId && ofwIds.has(a.ofwId)) || (a.referenceNumber && ofwRefNos.has(a.referenceNumber)) || a.ofwName;
  if (!ofwMatch) brokenAssistanceOfws++;
}
console.log(`- OFW Assistance with missing/broken OFW linkage: ${brokenAssistanceOfws}`);

// Check Walk-ins
const walkIns = db.walkIns || [];
console.log(`\nWalk-Ins (${walkIns.length}):`);

// Check Programs & Agencies
console.log(`\nPrograms (${(db.programs || []).length}):`);
(db.programs || []).forEach(p => console.log(`- [${p.acronym}] ${p.name} (Status: ${p.status || 'Active'})`));

console.log(`\nAgencies (${(db.agencies || []).length}):`);
(db.agencies || []).forEach(a => console.log(`- [${a.acronym}] ${a.name} (Status: ${a.status || 'Active'})`));

console.log(`\nFAQs (${(db.faqs || []).length}) across ${(db.faqCategories || []).length} categories`);
console.log(`\nCalendar Activities: ${(db.activities || []).length} events`);
console.log(`\nSignatories: ${(db.signatories || []).length} regional, ${(db.ohdoSignatories || []).length} OHDO`);
