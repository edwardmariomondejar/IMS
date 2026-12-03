const http = require('http');

function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch {
          parsed = data;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: parsed
        });
      });
    });
    req.on('error', err => reject(err));
    if (body) {
      if (typeof body === 'string') {
        req.write(body);
      } else {
        req.write(JSON.stringify(body));
      }
    }
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('       IMS SYSTEM-WIDE FUNCTIONAL TEST SUITE        ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;
  const results = [];

  function assert(testName, condition, details = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
      results.push({ name: testName, status: 'PASS', details });
    } else {
      console.error(`[FAIL] ${testName} - ${details}`);
      failed++;
      results.push({ name: testName, status: 'FAIL', details });
    }
  }

  try {
    // 1. Login and Logout Tests
    console.log('\n--- 1. Testing Authentication (Login/Logout) ---');
    const adminLogin = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { usernameOrEmail: 'admin01', password: 'ADMIN123' });

    assert('Admin Login', adminLogin.status === 200 && adminLogin.data.user && adminLogin.data.token,
      `Status: ${adminLogin.status}`);
    const adminToken = adminLogin.data?.token;

    const ohdoLogin = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { usernameOrEmail: 'ohdos01', password: 'OHDOS123' });

    assert('OHDOS Login (Koronadal)', ohdoLogin.status === 200 && ohdoLogin.data.user?.assignedMunicipality === 'Koronadal City',
      `Assigned: ${ohdoLogin.data?.user?.assignedMunicipality}`);
    const ohdoToken = ohdoLogin.data?.token;

    const dmwLogin = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { usernameOrEmail: 'dmwfocal01', password: 'DMW123' });
    assert('DMW Personnel Login', dmwLogin.status === 200 && dmwLogin.data.user?.role === 'DMW Personnel');
    const dmwToken = dmwLogin.data?.token;

    const pacdLogin = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { usernameOrEmail: 'pacd01', password: 'PACD123' });
    assert('PACD Login', pacdLogin.status === 200 && pacdLogin.data.user?.role === 'PACD');
    const pacdToken = pacdLogin.data?.token;

    // 2. OFW Registration and Updating
    console.log('\n--- 2. Testing OFW Registration & Updating ---');
    const testOfwData = {
      name: `Test OFW Audit ${Date.now()}`,
      contactNumber: '0917-999-8888',
      email: `test.audit.${Date.now()}@example.com`,
      municipalityCity: 'Koronadal City',
      province: 'South Cotabato',
      barangay: 'Barangay Zone III',
      countryOfEmployment: 'Saudi Arabia',
      passportNumber: 'P9876543A'
    };
    const regRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/ofw-records',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      }
    }, testOfwData);

    assert('OFW Registration', (regRes.status === 200 || regRes.status === 201) && regRes.data.ofw?.id,
      `Status: ${regRes.status}, OFW ID: ${regRes.data?.ofw?.ofwId}`);
    const createdOfw = regRes.data?.ofw;

    // 3. OFW Assistance Submission (Action Type: Assisted Only & Referral)
    console.log('\n--- 3. Testing OFW Assistance Submission ---');
    const assistData = {
      ofwId: createdOfw?.id,
      ofwName: createdOfw?.name,
      ofwContact: createdOfw?.contactNumber,
      ofwEmail: createdOfw?.email,
      ofwMunicipalityCity: createdOfw?.municipalityCity,
      concernCategory: 'Welfare / Reintegration',
      concern: 'Inquiry on LDAP Enterprise livelihood grant for returning OFW.',
      assistanceProvided: 'Provided orientation on LDAP guidelines and verified OFW return status.',
      actionType: 'assisted_only'
    };
    const assistRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/ofw-assistance',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ohdoToken}`
      }
    }, assistData);

    assert('OFW Assistance Submission (Assisted Only)', (assistRes.status === 200 || assistRes.status === 201) && assistRes.data.assistance?.referenceNumber,
      `Ref: ${assistRes.data?.assistance?.referenceNumber}`);

    // 4. DMW Referral Creation and Submission
    console.log('\n--- 4. Testing DMW Program Referral Creation ---');
    const refData = {
      ofwName: createdOfw?.name,
      ofwContact: createdOfw?.contactNumber,
      ofwEmail: createdOfw?.email,
      ofwMunicipalityCity: createdOfw?.municipalityCity,
      concernCategory: 'Reintegration Programs',
      concern: 'Endorsement to LDAP focal for livelihood starter kit evaluation.',
      assignedDivision: 'Reintegration Division',
      programId: 'prog-004',
      ofwId: createdOfw?.id
    };
    const refRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/referrals',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ohdoToken}`
      }
    }, refData);

    assert('DMW Program Referral Creation', (refRes.status === 200 || refRes.status === 201) && refRes.data.referenceNumber,
      `Reference: ${refRes.data?.referenceNumber}, Special Tracking Code: ${refRes.data?.referral?.specialTrackingCode}`);
    const createdReferral = refRes.data?.referral;

    // 5. Agency Endorsement Creation and Submission
    console.log('\n--- 5. Testing Agency Endorsement Creation ---');
    const endData = {
      parentRecordType: 'Referral',
      parentRecordId: createdReferral?.id,
      parentReferenceNumber: createdReferral?.referenceNumber,
      ofwId: createdOfw?.id,
      ofwName: createdOfw?.name,
      ofwContact: createdOfw?.contactNumber,
      ofwEmail: createdOfw?.email,
      ofwMunicipalityCity: createdOfw?.municipalityCity,
      agencyId: 'agency-002',
      reasonForEndorsement: 'Skills / vocational training assistance',
      serviceRequested: 'NC II Skills training scholarship endorsement.'
    };
    const endRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/endorsements',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ohdoToken}`
      }
    }, endData);

    assert('Agency Endorsement Creation', (endRes.status === 200 || endRes.status === 201) && endRes.data.endorsementNumber,
      `Endorsement No: ${endRes.data?.endorsementNumber}`);
    const createdEndorsement = endRes.data;

    // 6. Endorsement Letter Generation
    console.log('\n--- 6. Testing Endorsement Letter Generation ---');
    const letterRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: `/api/endorsements/${createdEndorsement?.id}/generate-letter`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ohdoToken}`
      }
    }, {});

    assert('Endorsement Letter Generation', (letterRes.status === 200 || letterRes.status === 201) && letterRes.data.document?.letterNumber,
      `Letter No: ${letterRes.data?.document?.letterNumber}`);

    // 7. Referral and Endorsement Tracking (Public & Internal)
    console.log('\n--- 7. Testing Public Request Tracking ---');
    const trackRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/referrals/track',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      referenceNumber: createdReferral?.referenceNumber,
      trackingCode: createdReferral?.specialTrackingCode
    });

    assert('Public Request Tracking by Ref + Tracking Code', trackRes.status === 200 && trackRes.data.found === true,
      `Found: ${trackRes.data?.found}, Status: ${trackRes.data?.status}`);

    // 8. OFW History Display
    console.log('\n--- 8. Testing OFW Referral & Endorsement History ---');
    const histRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: `/api/registered-ofws/${createdOfw?.id}/history`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });

    assert('OFW History Linkage & Aggregation',
      histRes.status === 200 && (histRes.data.referrals?.length > 0 || histRes.data.endorsements?.length > 0 || histRes.data.assistanceRecords?.length > 0),
      `Referrals: ${histRes.data?.referrals?.length}, Endorsements: ${histRes.data?.endorsements?.length}`);

    // 9. Calendar Activities Creation & Retrieval
    console.log('\n--- 9. Testing Calendar of Activities ---');
    const actData = {
      title: 'DMW Region XII Audit PEOS Orientation',
      description: 'Pre-Employment Orientation Seminar for prospective applicants in South Cotabato.',
      category: 'PEOS / Pre-Employment',
      date: '2026-05-15',
      time: '09:00 AM - 12:00 PM',
      venue: 'South Cotabato Gymnasium, Koronadal City',
      municipality: 'Koronadal City',
      province: 'South Cotabato',
      isPublic: true,
      status: 'Scheduled'
    };
    const actRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/activities',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      }
    }, actData);

    assert('Calendar Activity Creation', (actRes.status === 200 || actRes.status === 201) && actRes.data.id,
      `Activity ID: ${actRes.data?.id}`);

    // 10. Public Website Forms and Navigation
    console.log('\n--- 10. Testing Public Website Endpoints ---');
    const pubPrograms = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/programs',
      method: 'GET'
    });
    assert('Public DMW Programs API', pubPrograms.status === 200 && Array.isArray(pubPrograms.data) && pubPrograms.data.length >= 4,
      `Programs: ${pubPrograms.data?.length}`);

    const pubFaqs = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/faqs',
      method: 'GET'
    });
    assert('Public FAQs API', pubFaqs.status === 200 && Array.isArray(pubFaqs.data) && pubFaqs.data.length >= 10,
      `FAQs: ${pubFaqs.data?.length}`);

    const pubOhdos = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/ohdos-locations',
      method: 'GET'
    });
    assert('Public OHDOs Directory API', pubOhdos.status === 200 && Array.isArray(pubOhdos.data) && pubOhdos.data.length >= 20,
      `Locations: ${pubOhdos.data?.length}`);

    const chatRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/chat',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { query: 'Paano mag-apply sa Balik Pinay Balik Hanapbuhay?' });
    assert('Public MAYA Chatbot Inquiry API', chatRes.status === 200 && chatRes.data.answer,
      `Answer length: ${chatRes.data?.answer?.length}`);

    // 11. FAQ Management (Admin CRUD)
    console.log('\n--- 11. Testing FAQ Management ---');
    const faqData = {
      categoryId: 'cat-dmw-programs',
      categoryName: 'DMW Programs',
      question: 'Audit Test Question: Is there an application fee for DMW programs?',
      answer: 'No, all DMW Region XII reintegration and welfare programs are completely free of charge.',
      order: 99,
      status: 'Published'
    };
    const createFaqRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/faqs',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      }
    }, faqData);
    assert('Admin FAQ Creation', (createFaqRes.status === 200 || createFaqRes.status === 201) && createFaqRes.data.id,
      `FAQ ID: ${createFaqRes.data?.id}`);

    // 12. Admin Settings & User Management
    console.log('\n--- 12. Testing Admin Settings & User Management ---');
    const usersList = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/users',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert('Admin Users List', usersList.status === 200 && Array.isArray(usersList.data),
      `Users count: ${usersList.data?.length}`);

    const regOffice = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/regional-office',
      method: 'GET'
    });
    assert('Regional Office Settings', regOffice.status === 200 && regOffice.data.officeName,
      `Office: ${regOffice.data?.officeName}`);

    // 13. Reports, Searching, Filtering, and Pagination
    console.log('\n--- 13. Testing Reports, Searching & Pagination ---');
    const summaryRep = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/reports/summary',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert('Reports Summary Endpoint', summaryRep.status === 200 && typeof summaryRep.data.totalReferrals === 'number',
      `Total Referrals: ${summaryRep.data?.totalReferrals}`);

    const ofwDir = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/registered-ofws?page=1&limit=5&municipality=Koronadal%20City',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert('OFW Directory Filter & Pagination', ofwDir.status === 200 && Array.isArray(ofwDir.data.ofws),
      `Page: ${ofwDir.data?.page}, Count: ${ofwDir.data?.ofws?.length}`);

    // 14. Municipality-Based Access Restrictions
    console.log('\n--- 14. Testing Municipality-Based Access Restrictions ---');
    // Koronadal OHDOS user should only see Koronadal City records in registered-ofws
    const ohdoDir = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/registered-ofws',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${ohdoToken}` }
    });

    const allInKoronadal = (ohdoDir.data?.ofws || []).every(o =>
      (o.municipalityCity || '').toLowerCase().includes('koronadal')
    );
    assert('OHDOS Municipality Filter Enforcement in Registered OFWs',
      ohdoDir.status === 200 && allInKoronadal,
      `Records returned: ${ohdoDir.data?.ofws?.length}, All in Koronadal: ${allInKoronadal}`);

    // Non-authorized role (e.g. public or invalid token) cannot access
    const unauthDir = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/registered-ofws',
      method: 'GET'
    });
    assert('Unauthorized Access Blocked for Registered OFWs',
      unauthDir.status === 401,
      `Status: ${unauthDir.status}`);

    console.log('\n====================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================\n');

  } catch (err) {
    console.error('Fatal error during test execution:', err);
  }
}

runTests();
