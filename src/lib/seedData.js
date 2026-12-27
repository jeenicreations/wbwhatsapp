export const LEAD_STATUSES = [
  'New',
  'Called',
  'Interested',
  'Follow-up',
  'Closed',
  'Not Interested',
];

export const AD_SOURCES = ['Meta Lead Ad', 'WhatsApp', 'Manual'];

const BRAND_COLORS = [
  '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899',
  '#06B6D4', '#6366F1', '#14B8A6', '#F97316', '#84CC16',
];

export function getBrandColor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return BRAND_COLORS[Math.abs(hash) % BRAND_COLORS.length];
}

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60000).toISOString();
const hoursAgo = (h) => new Date(now - h * 3600000).toISOString();
const daysAgo = (d) => new Date(now - d * 86400000).toISOString();

export const INITIAL_COMPANIES = [
  { id: 'c01', name: 'World Building', pageId: '10492019001', adAccountId: 'act_88101', whatsappPhoneNumberId: '309481001', defaultPrice: '₹4,999', logoUrl: '', isActive: true, createdAt: daysAgo(120) },
  { id: 'c02', name: 'WebTeam Services', pageId: '10492019002', adAccountId: 'act_88102', whatsappPhoneNumberId: '309481002', defaultPrice: '₹9,999', logoUrl: '', isActive: true, createdAt: daysAgo(118) },
  { id: 'c03', name: 'GoVyapar', pageId: '10492019003', adAccountId: 'act_88103', whatsappPhoneNumberId: '309481003', defaultPrice: '₹2,499', logoUrl: '', isActive: true, createdAt: daysAgo(115) },
  { id: 'c04', name: 'Ment Neo', pageId: '10492019004', adAccountId: 'act_88104', whatsappPhoneNumberId: '309481004', defaultPrice: '₹3,999', logoUrl: '', isActive: true, createdAt: daysAgo(110) },
  { id: 'c05', name: 'AI Pulse Studio', pageId: '10492019005', adAccountId: 'act_88105', whatsappPhoneNumberId: '309481005', defaultPrice: '₹1,999', logoUrl: '', isActive: true, createdAt: daysAgo(105) },
  { id: 'c06', name: 'FinBot Pro', pageId: '10492019006', adAccountId: 'act_88106', whatsappPhoneNumberId: '309481006', defaultPrice: '₹5,499', logoUrl: '', isActive: true, createdAt: daysAgo(100) },
  { id: 'c07', name: 'AdCraft AI', pageId: '10492019007', adAccountId: 'act_88107', whatsappPhoneNumberId: '309481007', defaultPrice: '₹3,499', logoUrl: '', isActive: true, createdAt: daysAgo(98) },
  { id: 'c08', name: 'KalaAI Design', pageId: '10492019008', adAccountId: 'act_88108', whatsappPhoneNumberId: '309481008', defaultPrice: '₹1,499', logoUrl: '', isActive: true, createdAt: daysAgo(95) },
  { id: 'c09', name: 'VoiceMate India', pageId: '10492019009', adAccountId: 'act_88109', whatsappPhoneNumberId: '309481009', defaultPrice: '₹6,999', logoUrl: '', isActive: true, createdAt: daysAgo(90) },
  { id: 'c10', name: 'EduSpark AI', pageId: '10492019010', adAccountId: 'act_88110', whatsappPhoneNumberId: '309481010', defaultPrice: '₹2,999', logoUrl: '', isActive: true, createdAt: daysAgo(88) },
  { id: 'c11', name: 'ShopSense AI', pageId: '10492019011', adAccountId: 'act_88111', whatsappPhoneNumberId: '309481011', defaultPrice: '₹4,499', logoUrl: '', isActive: true, createdAt: daysAgo(85) },
  { id: 'c12', name: 'DocuFlow AI', pageId: '10492019012', adAccountId: 'act_88112', whatsappPhoneNumberId: '309481012', defaultPrice: '₹3,299', logoUrl: '', isActive: true, createdAt: daysAgo(82) },
  { id: 'c13', name: 'HealthNest AI', pageId: '10492019013', adAccountId: 'act_88113', whatsappPhoneNumberId: '309481013', defaultPrice: '₹7,999', logoUrl: '', isActive: true, createdAt: daysAgo(80) },
  { id: 'c14', name: 'LegalEase AI', pageId: '10492019014', adAccountId: 'act_88114', whatsappPhoneNumberId: '309481014', defaultPrice: '₹5,999', logoUrl: '', isActive: true, createdAt: daysAgo(76) },
  { id: 'c15', name: 'RealtyIQ', pageId: '10492019015', adAccountId: 'act_88115', whatsappPhoneNumberId: '309481015', defaultPrice: '₹8,499', logoUrl: '', isActive: true, createdAt: daysAgo(70) },
  { id: 'c16', name: 'HirePilot AI', pageId: '10492019016', adAccountId: 'act_88116', whatsappPhoneNumberId: '309481016', defaultPrice: '₹4,199', logoUrl: '', isActive: true, createdAt: daysAgo(68) },
  { id: 'c17', name: 'LogiTrack AI', pageId: '10492019017', adAccountId: 'act_88117', whatsappPhoneNumberId: '309481017', defaultPrice: '₹6,499', logoUrl: '', isActive: true, createdAt: daysAgo(60) },
  { id: 'c18', name: 'TaxGuru Smart', pageId: '10492019018', adAccountId: 'act_88118', whatsappPhoneNumberId: '309481018', defaultPrice: '₹1,799', logoUrl: '', isActive: true, createdAt: daysAgo(55) },
  { id: 'c19', name: 'PromptKart', pageId: '10492019019', adAccountId: 'act_88119', whatsappPhoneNumberId: '309481019', defaultPrice: '₹999', logoUrl: '', isActive: true, createdAt: daysAgo(45) },
  { id: 'c20', name: 'AutoCRM Cloud', pageId: '10492019020', adAccountId: 'act_88120', whatsappPhoneNumberId: '309481020', defaultPrice: '₹11,999', logoUrl: '', isActive: true, createdAt: daysAgo(40) },
  { id: 'c21', name: 'BrandForge AI', pageId: '10492019021', adAccountId: 'act_88121', whatsappPhoneNumberId: '309481021', defaultPrice: '₹3,799', logoUrl: '', isActive: true, createdAt: daysAgo(30) },
  { id: 'c22', name: 'SalesGenie 360', pageId: '10492019022', adAccountId: 'act_88122', whatsappPhoneNumberId: '309481022', defaultPrice: '₹5,299', logoUrl: '', isActive: false, createdAt: daysAgo(20) },
];

export const INITIAL_EMPLOYEES = [
  { id: 'emp-admin', name: 'Vikramaditya Rao', email: 'admin@nexuslead.in', phone: '+919820000001', role: 'admin', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(2), totalLeadsAssigned: 42 },
  { id: 'emp-01', name: 'Ananya Sharma', email: 'ananya@nexuslead.in', phone: '+919820010101', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: minsAgo(12), totalLeadsAssigned: 186 },
  { id: 'emp-02', name: 'Rohan Kulkarni', email: 'rohan@nexuslead.in', phone: '+919820010102', role: 'employee', assignedBrands: ['World Building', 'WebTeam Services', 'GoVyapar'], isActive: true, lastAssignedAt: minsAgo(24), totalLeadsAssigned: 174 },
  { id: 'emp-03', name: 'Priya Nair', email: 'priya@nexuslead.in', phone: '+919820010103', role: 'employee', assignedBrands: ['Ment Neo', 'EduSpark AI', 'AI Pulse Studio'], isActive: true, lastAssignedAt: minsAgo(35), totalLeadsAssigned: 168 },
  { id: 'emp-04', name: 'Arjun Mehta', email: 'arjun@nexuslead.in', phone: '+919820010104', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: minsAgo(48), totalLeadsAssigned: 192 },
  { id: 'emp-05', name: 'Kavya Reddy', email: 'kavya@nexuslead.in', phone: '+919820010105', role: 'employee', assignedBrands: ['GoVyapar', 'FinBot Pro', 'TaxGuru Smart'], isActive: true, lastAssignedAt: hoursAgo(1), totalLeadsAssigned: 159 },
  { id: 'emp-06', name: 'Siddharth Verma', email: 'siddharth@nexuslead.in', phone: '+919820010106', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(1), totalLeadsAssigned: 147 },
  { id: 'emp-07', name: 'Neha Joshi', email: 'neha@nexuslead.in', phone: '+919820010107', role: 'employee', assignedBrands: ['AdCraft AI', 'KalaAI Design', 'BrandForge AI'], isActive: true, lastAssignedAt: hoursAgo(2), totalLeadsAssigned: 163 },
  { id: 'emp-08', name: 'Karan Malhotra', email: 'karan@nexuslead.in', phone: '+919820010108', role: 'employee', assignedBrands: ['*'], isActive: false, lastAssignedAt: daysAgo(1), totalLeadsAssigned: 121 },
  { id: 'emp-09', name: 'Divya Iyer', email: 'divya@nexuslead.in', phone: '+919820010109', role: 'employee', assignedBrands: ['VoiceMate India', 'AutoCRM Cloud', 'SalesGenie 360'], isActive: true, lastAssignedAt: hoursAgo(2), totalLeadsAssigned: 155 },
  { id: 'emp-10', name: 'Rahul Deshmukh', email: 'rahul@nexuslead.in', phone: '+919820010110', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(3), totalLeadsAssigned: 149 },
  { id: 'emp-11', name: 'Sneha Gupta', email: 'sneha@nexuslead.in', phone: '+919820010111', role: 'employee', assignedBrands: ['HealthNest AI', 'LegalEase AI'], isActive: true, lastAssignedAt: hoursAgo(3), totalLeadsAssigned: 138 },
  { id: 'emp-12', name: 'Aditya Singh', email: 'aditya@nexuslead.in', phone: '+919820010112', role: 'employee', assignedBrands: ['RealtyIQ', 'LogiTrack AI'], isActive: true, lastAssignedAt: hoursAgo(4), totalLeadsAssigned: 144 },
  { id: 'emp-13', name: 'Pooja Bhatia', email: 'pooja@nexuslead.in', phone: '+919820010113', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(4), totalLeadsAssigned: 132 },
  { id: 'emp-14', name: 'Manish Tiwari', email: 'manish@nexuslead.in', phone: '+919820010114', role: 'employee', assignedBrands: ['ShopSense AI', 'PromptKart'], isActive: false, lastAssignedAt: daysAgo(2), totalLeadsAssigned: 98 },
  { id: 'emp-15', name: 'Ritu Agarwal', email: 'ritu@nexuslead.in', phone: '+919820010115', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(5), totalLeadsAssigned: 161 },
  { id: 'emp-16', name: 'Nikhil Jain', email: 'nikhil@nexuslead.in', phone: '+919820010116', role: 'employee', assignedBrands: ['DocuFlow AI', 'HirePilot AI'], isActive: true, lastAssignedAt: hoursAgo(5), totalLeadsAssigned: 127 },
  { id: 'emp-17', name: 'Swati Pandey', email: 'swati@nexuslead.in', phone: '+919820010117', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(6), totalLeadsAssigned: 151 },
  { id: 'emp-18', name: 'Varun Khanna', email: 'varun@nexuslead.in', phone: '+919820010118', role: 'employee', assignedBrands: ['World Building', 'Ment Neo'], isActive: true, lastAssignedAt: hoursAgo(6), totalLeadsAssigned: 140 },
  { id: 'emp-19', name: 'Meera Menon', email: 'meera@nexuslead.in', phone: '+919820010119', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(7), totalLeadsAssigned: 135 },
  { id: 'emp-20', name: 'Gaurav Saxena', email: 'gaurav@nexuslead.in', phone: '+919820010120', role: 'employee', assignedBrands: ['GoVyapar', 'WebTeam Services'], isActive: true, lastAssignedAt: hoursAgo(8), totalLeadsAssigned: 129 },
  { id: 'emp-21', name: 'Tanya Kapoor', email: 'tanya@nexuslead.in', phone: '+919820010121', role: 'employee', assignedBrands: ['*'], isActive: true, lastAssignedAt: hoursAgo(9), totalLeadsAssigned: 118 },
];

export const INITIAL_LEADS = [
  { id: 'l01', name: 'Aarav Patel', phone: '+919876543210', email: 'aarav.patel@gmail.com', interestedBrands: ['World Building', 'GoVyapar'], primaryBrand: 'World Building', campaignName: 'AI SaaS Founder Q4', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-01', assignedEmployeeName: 'Ananya Sharma', status: 'New', notes: [{ text: 'Captured via Meta Lead Form — Campaign: AI SaaS Founder Q4', addedBy: 'Meta Webhook', timestamp: minsAgo(8) }, { text: 'Re-inquired for GoVyapar via WhatsApp', addedBy: 'Meta Webhook', timestamp: minsAgo(3) }], createdAt: minsAgo(8), updatedAt: minsAgo(3) },
  { id: 'l02', name: 'Deepika Chauhan', phone: '+919811223344', email: 'deepika.c@yahoo.in', interestedBrands: ['GoVyapar'], primaryBrand: 'GoVyapar', campaignName: 'GST Billing Offer', adSource: 'WhatsApp', assignedEmployeeId: 'emp-01', assignedEmployeeName: 'Ananya Sharma', status: 'Interested', notes: [{ text: 'Asked for annual plan discount via WhatsApp.', addedBy: 'Ananya Sharma', timestamp: minsAgo(25) }], createdAt: minsAgo(45), updatedAt: minsAgo(25) },
  { id: 'l03', name: 'Harshvardhan Rao', phone: '+919820334455', email: 'harsh.rao@company.in', interestedBrands: ['WebTeam Services'], primaryBrand: 'WebTeam Services', campaignName: 'Website Redesign Promo', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-02', assignedEmployeeName: 'Rohan Kulkarni', status: 'Called', notes: [{ text: 'Spoke for 4 mins. Wants e-commerce demo tomorrow.', addedBy: 'Rohan Kulkarni', timestamp: minsAgo(55) }], createdAt: hoursAgo(2), updatedAt: minsAgo(55) },
  { id: 'l04', name: 'Ishita Banerjee', phone: '+919830445566', email: 'ishita.b@gmail.com', interestedBrands: ['Ment Neo', 'EduSpark AI'], primaryBrand: 'Ment Neo', campaignName: 'AI Mentorship Cohort', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-03', assignedEmployeeName: 'Priya Nair', status: 'Follow-up', notes: [{ text: 'Callback scheduled at 5:00 PM IST.', addedBy: 'Priya Nair', timestamp: hoursAgo(1) }], createdAt: hoursAgo(3), updatedAt: hoursAgo(1) },
  { id: 'l05', name: 'Rajeshwar Tiwari', phone: '+919840556677', email: 'raj.tiwari@outlook.com', interestedBrands: ['FinBot Pro'], primaryBrand: 'FinBot Pro', campaignName: 'CFO Automation Ads', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-05', assignedEmployeeName: 'Kavya Reddy', status: 'Closed', notes: [{ text: 'Payment link sent & received ₹5,499.', addedBy: 'Kavya Reddy', timestamp: hoursAgo(2) }], createdAt: hoursAgo(5), updatedAt: hoursAgo(2) },
  { id: 'l06', name: 'Sanya Mirza-Khan', phone: '+919850667788', email: 'sanya.mk@gmail.com', interestedBrands: ['AI Pulse Studio'], primaryBrand: 'AI Pulse Studio', campaignName: 'Reels AI Video Pack', adSource: 'WhatsApp', assignedEmployeeId: 'emp-01', assignedEmployeeName: 'Ananya Sharma', status: 'Follow-up', notes: [{ text: 'Requested sample portfolio video.', addedBy: 'Ananya Sharma', timestamp: hoursAgo(1) }], createdAt: hoursAgo(4), updatedAt: hoursAgo(1) },
  { id: 'l07', name: 'Kunal Deshpande', phone: '+919860778899', email: 'kunal.d@bizmail.in', interestedBrands: ['AdCraft AI', 'BrandForge AI'], primaryBrand: 'AdCraft AI', campaignName: 'ROAS Booster Meta', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-07', assignedEmployeeName: 'Neha Joshi', status: 'Interested', notes: [{ text: 'Agency owner with 14 clients. High intent!', addedBy: 'Neha Joshi', timestamp: hoursAgo(2) }], createdAt: hoursAgo(6), updatedAt: hoursAgo(2) },
  { id: 'l08', name: 'Nandini Subramanian', phone: '+919870889900', email: 'nandini.s@gmail.com', interestedBrands: ['VoiceMate India'], primaryBrand: 'VoiceMate India', campaignName: 'AI Calling Agent Demo', adSource: 'WhatsApp', assignedEmployeeId: 'emp-09', assignedEmployeeName: 'Divya Iyer', status: 'New', notes: [{ text: 'WhatsApp message: "Send Hindi demo audio"', addedBy: 'Meta Webhook', timestamp: minsAgo(19) }], createdAt: minsAgo(19), updatedAt: minsAgo(19) },
  { id: 'l09', name: 'Mohit Aggarwal', phone: '+919880990011', email: 'mohit.agg@gmail.com', interestedBrands: ['RealtyIQ'], primaryBrand: 'RealtyIQ', campaignName: 'Broker CRM Campaign', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-12', assignedEmployeeName: 'Aditya Singh', status: 'Called', notes: [{ text: 'Busy in site visit, call back after 6 PM.', addedBy: 'Aditya Singh', timestamp: hoursAgo(3) }], createdAt: hoursAgo(7), updatedAt: hoursAgo(3) },
  { id: 'l10', name: 'Shruti Kulkarni', phone: '+919890112233', email: 'shruti.k@gmail.com', interestedBrands: ['KalaAI Design'], primaryBrand: 'KalaAI Design', campaignName: 'Festival Poster AI', adSource: 'WhatsApp', assignedEmployeeId: 'emp-01', assignedEmployeeName: 'Ananya Sharma', status: 'New', notes: [{ text: 'Interested in monthly pack ₹1,499.', addedBy: 'Meta Webhook', timestamp: minsAgo(32) }], createdAt: minsAgo(32), updatedAt: minsAgo(32) },
  { id: 'l11', name: 'Pranav Joshi', phone: '+919701223344', email: 'pranav.j@techcorp.in', interestedBrands: ['AutoCRM Cloud', 'SalesGenie 360'], primaryBrand: 'AutoCRM Cloud', campaignName: 'Enterprise Automation', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-09', assignedEmployeeName: 'Divya Iyer', status: 'Interested', notes: [{ text: 'Wants proposal for 45-seat telecalling team.', addedBy: 'Divya Iyer', timestamp: hoursAgo(2) }], createdAt: daysAgo(1), updatedAt: hoursAgo(2) },
  { id: 'l12', name: 'Bhavna Mehta', phone: '+919712334455', email: 'bhavna.m@gmail.com', interestedBrands: ['HealthNest AI'], primaryBrand: 'HealthNest AI', campaignName: 'Clinic Booking AI', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-11', assignedEmployeeName: 'Sneha Gupta', status: 'Follow-up', notes: [{ text: 'Discussing with clinic partner.', addedBy: 'Sneha Gupta', timestamp: hoursAgo(4) }], createdAt: daysAgo(1), updatedAt: hoursAgo(4) },
  { id: 'l13', name: 'Yashwant Rao', phone: '+919723445566', email: 'yashwant@gmail.com', interestedBrands: ['LegalEase AI'], primaryBrand: 'LegalEase AI', campaignName: 'Contract AI Drafts', adSource: 'Manual', assignedEmployeeId: 'emp-11', assignedEmployeeName: 'Sneha Gupta', status: 'Not Interested', notes: [{ text: 'Already using in-house counsel software.', addedBy: 'Sneha Gupta', timestamp: hoursAgo(8) }], createdAt: daysAgo(2), updatedAt: hoursAgo(8) },
  { id: 'l14', name: 'Pallavi Deshmukh', phone: '+919734556677', email: 'pallavi.d@gmail.com', interestedBrands: ['DocuFlow AI'], primaryBrand: 'DocuFlow AI', campaignName: 'Invoice OCR Launch', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-16', assignedEmployeeName: 'Nikhil Jain', status: 'Closed', notes: [{ text: 'Onboarded on starter plan.', addedBy: 'Nikhil Jain', timestamp: daysAgo(1) }], createdAt: daysAgo(3), updatedAt: daysAgo(1) },
  { id: 'l15', name: 'Sameer Qureshi', phone: '+919745667788', email: 'sameer.q@gmail.com', interestedBrands: ['World Building', 'WebTeam Services'], primaryBrand: 'World Building', campaignName: 'Meta CTWA Special', adSource: 'WhatsApp', assignedEmployeeId: 'emp-01', assignedEmployeeName: 'Ananya Sharma', status: 'Closed', notes: [{ text: 'Paid ₹4,999 via UPI. Shared onboarding doc.', addedBy: 'Ananya Sharma', timestamp: hoursAgo(5) }], createdAt: daysAgo(1), updatedAt: hoursAgo(5) },
  { id: 'l16', name: 'Tanvi Saxena', phone: '+919756778899', email: 'tanvi.s@gmail.com', interestedBrands: ['TaxGuru Smart'], primaryBrand: 'TaxGuru Smart', campaignName: 'ITR AI Filing', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-05', assignedEmployeeName: 'Kavya Reddy', status: 'New', notes: [{ text: 'Captured via Meta Lead Form.', addedBy: 'Meta Webhook', timestamp: minsAgo(41) }], createdAt: minsAgo(41), updatedAt: minsAgo(41) },
  { id: 'l17', name: 'Vivek Oberoi-Jain', phone: '+919767889900', email: 'vivek.oj@gmail.com', interestedBrands: ['HirePilot AI'], primaryBrand: 'HirePilot AI', campaignName: 'HR Screening AI', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-16', assignedEmployeeName: 'Nikhil Jain', status: 'Interested', notes: [{ text: 'Demo booked for Friday 11 AM.', addedBy: 'Nikhil Jain', timestamp: hoursAgo(3) }], createdAt: daysAgo(2), updatedAt: hoursAgo(3) },
  { id: 'l18', name: 'Aishwarya Menon', phone: '+919778990011', email: 'aish.menon@gmail.com', interestedBrands: ['ShopSense AI', 'GoVyapar'], primaryBrand: 'ShopSense AI', campaignName: 'D2C Retention Ads', adSource: 'WhatsApp', assignedEmployeeId: 'emp-04', assignedEmployeeName: 'Arjun Mehta', status: 'Follow-up', notes: [{ text: 'Asked for Shopify integration guide.', addedBy: 'Arjun Mehta', timestamp: hoursAgo(6) }], createdAt: daysAgo(2), updatedAt: hoursAgo(6) },
  { id: 'l19', name: 'Chirag Bhatt', phone: '+919789001122', email: 'chirag.b@gmail.com', interestedBrands: ['LogiTrack AI'], primaryBrand: 'LogiTrack AI', campaignName: 'Fleet AI Tracking', adSource: 'Meta Lead Ad', assignedEmployeeId: 'emp-12', assignedEmployeeName: 'Aditya Singh', status: 'New', notes: [{ text: 'Captured via Meta Lead Form.', addedBy: 'Meta Webhook', timestamp: minsAgo(15) }], createdAt: minsAgo(15), updatedAt: minsAgo(15) },
  { id: 'l20', name: 'Roshni Kapoor', phone: '+919790112233', email: 'roshni.k@gmail.com', interestedBrands: ['PromptKart'], primaryBrand: 'PromptKart', campaignName: '1000+ AI Prompts', adSource: 'WhatsApp', assignedEmployeeId: 'emp-01', assignedEmployeeName: 'Ananya Sharma', status: 'Called', notes: [{ text: 'Line busy, will retry in 2 hours.', addedBy: 'Ananya Sharma', timestamp: minsAgo(50) }], createdAt: hoursAgo(2), updatedAt: minsAgo(50) },
];

export const INITIAL_BROADCASTS = [
  {
    id: 'bc-01',
    title: 'Weekend Price Drop — World Building & GoVyapar',
    targetBrands: ['World Building', 'GoVyapar'],
    targetStatuses: ['Interested', 'Follow-up'],
    messageType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    templateName: 'daily_price_offer_v2',
    bodyText: 'Hi {{1}}! Today\'s special price for {{2}} is just {{3}}. Lock your slot before midnight!',
    variables: { todayPrice: '₹3,999', offerLink: 'https://nexuslead.in/offer/weekend' },
    scheduledAt: hoursAgo(6),
    status: 'Completed',
    stats: { total: 428, sent: 426, delivered: 412, read: 318, failed: 2 },
    createdAt: hoursAgo(6),
  },
  {
    id: 'bc-02',
    title: 'WebTeam Services — AI Website Launch Promo',
    targetBrands: ['WebTeam Services'],
    targetStatuses: ['New', 'Called', 'Interested'],
    messageType: 'video',
    mediaUrl: '',
    templateName: 'promo_video_launch',
    bodyText: 'Hello {{1}}, watch how {{2}} builds high-converting AI websites in 72 hours. Today\'s package: {{3}}.',
    variables: { todayPrice: '₹8,499', offerLink: 'https://nexuslead.in/webteam' },
    scheduledAt: daysAgo(2),
    status: 'Completed',
    stats: { total: 615, sent: 610, delivered: 590, read: 441, failed: 5 },
    createdAt: daysAgo(2),
  },
  {
    id: 'bc-03',
    title: 'Ment Neo — New Batch Seat Reminder',
    targetBrands: ['Ment Neo', 'EduSpark AI'],
    targetStatuses: ['Follow-up'],
    messageType: 'text',
    mediaUrl: '',
    templateName: 'batch_reminder_v1',
    bodyText: 'Hi {{1}}, only 6 seats left for {{2}} Cohort starting Monday. Enroll today at {{3}}.',
    variables: { todayPrice: '₹2,999', offerLink: 'https://nexuslead.in/mentneo' },
    scheduledAt: daysAgo(4),
    status: 'Completed',
    stats: { total: 190, sent: 190, delivered: 184, read: 149, failed: 0 },
    createdAt: daysAgo(4),
  },
];
