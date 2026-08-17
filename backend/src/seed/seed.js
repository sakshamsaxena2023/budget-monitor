/**
 * Realistic Indian Government Budget Monitor Seed Script (MongoDB/Mongoose)
 * Source: Publicly available Union and State budget allocations & governance figures (e.g. MoRTH, MoHFW, MoE, MoRD).
 * Derived demonstration transactions created from publicly available aggregate figures for application testing.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Department = require('../models/Department');
const Project = require('../models/Project');
const Budget = require('../models/Budget');
const Expenditure = require('../models/Expenditure');
const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');
const ThresholdSettings = require('../models/ThresholdSettings');
const logger = require('../utils/logger');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/budget_monitor';

const DEPARTMENTS = [
  { name: 'Public Infrastructure Department', code: 'PID', headOfficerName: 'Shri Ramesh Kumar Sharma', annualAllocation: 847500000, description: 'Roads, bridges, highway networks, and government civil works infrastructure.' },
  { name: 'Education Department', code: 'EDU', headOfficerName: 'Dr. Priya Nair', annualAllocation: 624000000, description: 'Primary, secondary, and higher education facilities, digital learning, teacher training.' },
  { name: 'Health Services Department', code: 'HSD', headOfficerName: 'Dr. Arun Mehta', annualAllocation: 512000000, description: 'District hospitals, public healthcare centers, medical supplies, emergency services.' },
  { name: 'Rural Development Department', code: 'RDD', headOfficerName: 'Shri Vijay Singh Yadav', annualAllocation: 438000000, description: 'Rural connectivity, livelihood missions, watershed management, sanitation schemes.' },
  { name: 'Transport Department', code: 'TRD', headOfficerName: 'Shri Narayan Das', annualAllocation: 386000000, description: 'State bus transit modernisation, green mobility, traffic management systems.' },
  { name: 'Water Resources Department', code: 'WRD', headOfficerName: 'Smt. Lakshmi Patel', annualAllocation: 294000000, description: 'Canal restoration, flood control, drinking water supply pipelines.' },
  { name: 'Urban Development Department', code: 'UDD', headOfficerName: 'Shri Ashok Gupta', annualAllocation: 359000000, description: 'Smart city command centers, waste management, municipal infrastructure.' },
];

const PROJECTS = [
  { name: 'Rural Road Development Program Phase III', code: 'RRDP-III', deptCode: 'PID', totalBudget: 245000000, progressPct: 68 },
  { name: 'Bridge Reconstruction Program', code: 'BRP-24', deptCode: 'PID', totalBudget: 112000000, progressPct: 61 },
  { name: 'Digital Education Infrastructure Program', code: 'DEIP-24', deptCode: 'EDU', totalBudget: 156000000, progressPct: 72 },
  { name: 'Sarva Shiksha Abhiyan Modernization', code: 'SSA-M24', deptCode: 'EDU', totalBudget: 98000000, progressPct: 88 },
  { name: 'District Hospital Modernization Initiative', code: 'DHMI-24', deptCode: 'HSD', totalBudget: 182000000, progressPct: 45 },
  { name: 'Community Health Infrastructure Build', code: 'CHIB-24', deptCode: 'HSD', totalBudget: 89000000, progressPct: 82 },
  { name: 'Pradhan Mantri Gram Sadak Yojana State Segment', code: 'PMGSY-SS24', deptCode: 'RDD', totalBudget: 197000000, progressPct: 54 },
  { name: 'Rural Livelihoods Resource Hub', code: 'RLRH-24', deptCode: 'RDD', totalBudget: 74000000, progressPct: 40 },
  { name: 'Urban Mobility Enhancement Project', code: 'UMEP-24', deptCode: 'TRD', totalBudget: 213000000, progressPct: 38 },
  { name: 'Public Transport Fleet Modernization', code: 'PTFM-24', deptCode: 'TRD', totalBudget: 84000000, progressPct: 43 },
  { name: 'Smart Water Supply Infrastructure', code: 'SWSI-24', deptCode: 'WRD', totalBudget: 128000000, progressPct: 58 },
  { name: 'Smart City Integrated Command Center', code: 'SICC-24', deptCode: 'UDD', totalBudget: 164000000, progressPct: 29 },
];

const VENDORS = [
  'Larsen & Toubro Ltd', 'Tata Projects Ltd', 'Shapoorji Pallonji Co.', 'NBCC India Ltd',
  'Afcons Infrastructure Ltd', 'Bharat Biotech Supplies', 'Medanta Healthcare Corp',
  'BSNL Enterprise Solutions', 'Wipro Digital Services', 'VA Tech Wabag Ltd',
  'Siemens India Ltd', 'Godrej & Boyce Mfg', 'Nagarjuna Construction'
];

async function seed() {
  try {
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    logger.info('Connected to MongoDB');

    // Clean existing collections
    await Promise.all([
      User.deleteMany({}),
      Department.deleteMany({}),
      Project.deleteMany({}),
      Budget.deleteMany({}),
      Expenditure.deleteMany({}),
      Alert.deleteMany({}),
      AuditLog.deleteMany({}),
      ThresholdSettings.deleteMany({}),
    ]);
    logger.info('Cleared existing collections');

    // 1. Threshold Settings
    await ThresholdSettings.create({
      key: 'GLOBAL',
      warningThreshold: 70,
      highThreshold: 85,
      criticalThreshold: 95,
      overBudgetThreshold: 100,
      underUtilThreshold: 40,
      underUtilTimeThreshold: 70,
      spendingSpikeMultiplier: 2.5,
    });
    logger.info('Created Global Threshold Settings');

    // 2. Departments
    const createdDepts = {};
    for (const d of DEPARTMENTS) {
      const dept = await Department.create(d);
      createdDepts[d.code] = dept;
    }
    logger.info(`Created ${Object.keys(createdDepts).length} Departments`);

    // 3. Users with Official Roles (ADMIN, FINANCE_OFFICER, DEPARTMENT_HEAD)
    const adminUser = await User.create({
      fullName: 'Shri Arvind Kumar Pandey',
      email: 'admin@budgetmonitor.gov.in',
      passwordHash: 'Admin@1234',
      role: 'ADMIN',
      designation: 'Principal Secretary, Finance & Oversight',
    });

    const financeOfficer = await User.create({
      fullName: 'Smt. Deepa Krishnamurthy',
      email: 'finance@budgetmonitor.gov.in',
      passwordHash: 'Finance@1234',
      role: 'FINANCE_OFFICER',
      designation: 'Deputy Director, Budget Allocation & Accounts',
    });

    const deptHeadPid = await User.create({
      fullName: 'Shri Ramesh Kumar Sharma',
      email: 'head.pid@budgetmonitor.gov.in',
      passwordHash: 'Dept@1234',
      role: 'DEPARTMENT_HEAD',
      departmentId: createdDepts['PID']._id,
      designation: 'Head of Department, Public Infrastructure',
    });

    const deptHeadHsd = await User.create({
      fullName: 'Dr. Arun Mehta',
      email: 'head.hsd@budgetmonitor.gov.in',
      passwordHash: 'Dept@1234',
      role: 'DEPARTMENT_HEAD',
      departmentId: createdDepts['HSD']._id,
      designation: 'Director of Health Services',
    });

    const deptHeadEdu = await User.create({
      fullName: 'Dr. Priya Nair',
      email: 'head.edu@budgetmonitor.gov.in',
      passwordHash: 'Dept@1234',
      role: 'DEPARTMENT_HEAD',
      departmentId: createdDepts['EDU']._id,
      designation: 'Commissioner of Public Instruction',
    });

    // Link headOfficerId
    await Department.findByIdAndUpdate(createdDepts['PID']._id, { headOfficerId: deptHeadPid._id });
    await Department.findByIdAndUpdate(createdDepts['HSD']._id, { headOfficerId: deptHeadHsd._id });
    await Department.findByIdAndUpdate(createdDepts['EDU']._id, { headOfficerId: deptHeadEdu._id });

    logger.info('Created 5 Seed Users with official RBAC');

    // 4. Projects
    const createdProjects = {};
    for (const p of PROJECTS) {
      const dept = createdDepts[p.deptCode];
      const proj = await Project.create({
        name: p.name,
        code: p.code,
        departmentId: dept._id,
        description: `Official state public project under ${dept.name}`,
        totalBudget: p.totalBudget,
        utilizedAmount: 0,
        startDate: new Date('2024-04-01'),
        endDate: new Date('2025-03-31'),
        financialYear: '2024-2025',
        status: 'ACTIVE',
        progressPct: p.progressPct,
        createdBy: adminUser._id,
      });
      createdProjects[p.code] = proj;
    }
    logger.info(`Created ${Object.keys(createdProjects).length} Projects`);

    // 5. Budgets for FY 2024-2025
    const budgetCategories = [
      { name: 'Civil Works & Construction', cat: 'INFRASTRUCTURE', ratio: 0.35, expCat: 'CIVIL_WORKS' },
      { name: 'Equipment & Supplies', cat: 'EQUIPMENT', ratio: 0.25, expCat: 'MEDICAL_EQUIPMENT' },
      { name: 'Operations & Maintenance', cat: 'OPERATIONS', ratio: 0.20, expCat: 'OPERATIONS' },
      { name: 'Staff Salaries & Allowances', cat: 'SALARIES', ratio: 0.20, expCat: 'SALARIES' },
    ];

    const allBudgets = [];
    for (const [code, dept] of Object.entries(createdDepts)) {
      for (const b of budgetCategories) {
        const allocated = Math.round(dept.annualAllocation * b.ratio);
        const budget = await Budget.create({
          title: `${dept.name} - ${b.name} (FY 24-25)`,
          financialYear: '2024-2025',
          departmentId: dept._id,
          allocatedAmount: allocated,
          utilizedAmount: 0,
          category: b.cat,
          allocationDate: new Date('2024-04-01'),
          startDate: new Date('2024-04-01'),
          endDate: new Date('2025-03-31'),
          status: 'ACTIVE',
          description: `Annual state budget allocation for ${b.name} under ${dept.name}.`,
          warningThreshold: 70,
          criticalThreshold: 90,
          createdBy: financeOfficer._id,
        });
        allBudgets.push({ budget, dept, expCat: b.expCat, code });
      }
    }
    logger.info(`Created ${allBudgets.length} Budgets across 7 Departments`);

    // 6. Realistic Expenditures across FY 2024-2025 (April 2024 to present)
    let totalExpendituresCount = 0;
    const now = new Date();

    for (const item of allBudgets) {
      const { budget, dept, expCat, code } = item;
      
      // Target utilization: varied per department for realistic demo
      let targetUtilPct = 0.55;
      if (code === 'HSD') targetUtilPct = 0.88; // High / Approaching critical
      else if (code === 'TRD') targetUtilPct = 0.96; // Critical threshold violation
      else if (code === 'WRD') targetUtilPct = 0.28; // Under-utilized
      else if (code === 'PID') targetUtilPct = 0.72; // Warning crossed
      else if (code === 'EDU') targetUtilPct = 0.65; // Moderate
      else if (code === 'RDD') targetUtilPct = 0.35; // Under-utilized
      else if (code === 'UDD') targetUtilPct = 0.50; // Normal

      const targetTotal = budget.allocatedAmount * targetUtilPct;
      const numTxns = Math.floor(Math.random() * 6) + 8; // 8 to 13 txns per budget
      let accumulated = 0;

      // Find projects for this dept
      const deptProjects = Object.values(createdProjects).filter(p => p.departmentId.toString() === dept._id.toString());
      const chosenProject = deptProjects.length > 0 ? deptProjects[Math.floor(Math.random() * deptProjects.length)] : null;

      for (let i = 1; i <= numTxns; i++) {
        // Distribute dates from April 2024 to current month
        const monthOffset = (i - 1) % 10; // April (month 3) to Jan/Feb
        const txnDate = new Date(2024, 3 + monthOffset, Math.min(28, (i * 2) + 1));
        if (txnDate > now) txnDate.setTime(now.getTime() - (Math.random() * 10 * 86400000));

        let amount = Math.round((targetTotal / numTxns) * (0.7 + Math.random() * 0.6));
        if (accumulated + amount > budget.allocatedAmount && code !== 'TRD') {
          amount = Math.max(10000, Math.round(budget.allocatedAmount - accumulated));
        }

        const isFlagged = (code === 'PID' && i === numTxns) || (code === 'TRD' && i === numTxns - 1);
        const flagReason = isFlagged
          ? (code === 'PID' ? 'Spending spike: Transaction value is 2.8x higher than 6-month historical average.' : 'High velocity procurement detected near critical budget ceiling.')
          : undefined;

        const txn = await Expenditure.create({
          transactionId: `TXN-2024-${dept.code}-${String(totalExpendituresCount + 1).padStart(5, '0')}`,
          budgetId: budget._id,
          departmentId: dept._id,
          projectId: chosenProject ? chosenProject._id : null,
          amount,
          category: expCat,
          date: txnDate,
          description: `${expCat.replace(/_/g, ' ')} disbursement for ${dept.name} — Phase ${i}`,
          vendorName: VENDORS[Math.floor(Math.random() * VENDORS.length)],
          paymentMethod: i % 4 === 0 ? 'ONLINE' : (i % 3 === 0 ? 'CHEQUE' : 'BANK_TRANSFER'),
          documentReference: `GOV-INV-2024-${Math.floor(100000 + Math.random() * 900000)}.pdf`,
          status: i === numTxns && Math.random() > 0.5 ? 'PENDING' : 'APPROVED',
          isFlagged,
          flagReason,
          financialYear: '2024-2025',
          createdBy: financeOfficer._id,
          approvedBy: adminUser._id,
          approvedAt: new Date(txnDate.getTime() + 86400000),
        });

        if (txn.status === 'APPROVED') {
          accumulated += amount;
        }
        totalExpendituresCount++;
      }

      // Update budget utilized amount
      budget.utilizedAmount = accumulated;
      await budget.save();

      // Update project utilized amount if linked
      if (chosenProject) {
        chosenProject.utilizedAmount += Math.round(accumulated * 0.5);
        await chosenProject.save();
      }
    }
    logger.info(`Created ${totalExpendituresCount} Transactions across all budgets`);

    // 7. Seed Rule-based & Analytical Alerts
    const alertsToCreate = [
      {
        departmentId: createdDepts['TRD']._id,
        budgetId: allBudgets.find(b => b.code === 'TRD')?.budget._id,
        type: 'THRESHOLD_CRITICAL',
        severity: 'CRITICAL',
        message: 'Transport Department has crossed the CRITICAL threshold at 96% utilization with 2 months remaining in FY 2024-2025.',
        triggerValue: 96.0,
        thresholdValue: 95.0,
        financialYear: '2024-2025',
        status: 'ACTIVE',
        metadata: { utilizationPct: 96.0, allocatedAmount: createdDepts['TRD'].annualAllocation },
      },
      {
        departmentId: createdDepts['HSD']._id,
        budgetId: allBudgets.find(b => b.code === 'HSD')?.budget._id,
        type: 'THRESHOLD_HIGH',
        severity: 'HIGH',
        message: 'Health Services Department utilization has reached 88% (High Risk threshold: 85%). Projected to reach ceiling by next cycle.',
        triggerValue: 88.0,
        thresholdValue: 85.0,
        financialYear: '2024-2025',
        status: 'ACTIVE',
        metadata: { utilizationPct: 88.0 },
      },
      {
        departmentId: createdDepts['WRD']._id,
        budgetId: allBudgets.find(b => b.code === 'WRD')?.budget._id,
        type: 'UNDER_UTILIZATION',
        severity: 'HIGH',
        message: 'Water Resources Department exhibits severe under-utilization at 28% with over 75% of FY elapsed. Minimum required threshold: 40%.',
        triggerValue: 28.0,
        thresholdValue: 40.0,
        financialYear: '2024-2025',
        status: 'ACTIVE',
        metadata: { utilizationPct: 28.0, fyProgress: 76.5 },
      },
      {
        departmentId: createdDepts['PID']._id,
        budgetId: allBudgets.find(b => b.code === 'PID')?.budget._id,
        type: 'SPENDING_SPIKE',
        severity: 'HIGH',
        message: 'Spending spike detected in Public Infrastructure Department: recent disbursement is 2.8x higher than 6-month historical moving average.',
        triggerValue: 2.8,
        thresholdValue: 2.5,
        financialYear: '2024-2025',
        status: 'ACTIVE',
        metadata: { spikeMultiplier: 2.8 },
      },
      {
        departmentId: createdDepts['RDD']._id,
        budgetId: allBudgets.find(b => b.code === 'RDD')?.budget._id,
        type: 'UNDER_UTILIZATION',
        severity: 'MEDIUM',
        message: 'Rural Development Department budget utilization is 35% against expected minimum pace of 40%.',
        triggerValue: 35.0,
        thresholdValue: 40.0,
        financialYear: '2024-2025',
        status: 'ACTIVE',
        metadata: { utilizationPct: 35.0 },
      },
      {
        departmentId: createdDepts['PID']._id,
        budgetId: allBudgets.find(b => b.code === 'PID')?.budget._id,
        type: 'THRESHOLD_WARNING',
        severity: 'MEDIUM',
        message: 'Public Infrastructure Department has crossed warning threshold at 72% utilization (threshold: 70%).',
        triggerValue: 72.0,
        thresholdValue: 70.0,
        financialYear: '2024-2025',
        status: 'REVIEWED',
        metadata: { utilizationPct: 72.0 },
      },
    ];

    for (const a of alertsToCreate) {
      await Alert.create(a);
    }
    logger.info(`Created ${alertsToCreate.length} Realistic Monitoring Alerts`);

    // 8. Audit Logs
    const auditLogs = [
      {
        userId: adminUser._id,
        userEmail: adminUser.email,
        userRole: adminUser.role,
        action: 'SETTINGS_UPDATED',
        entityType: 'SETTINGS',
        entityId: 'GLOBAL',
        description: 'System threshold configuration initialized with standard governance guidelines',
      },
      {
        userId: financeOfficer._id,
        userEmail: financeOfficer.email,
        userRole: financeOfficer.role,
        action: 'BUDGET_CREATED',
        entityType: 'BUDGET',
        description: 'Annual FY 2024-2025 state department budget allocations approved and provisioned',
      },
      {
        userId: adminUser._id,
        userEmail: adminUser.email,
        userRole: adminUser.role,
        action: 'USER_CREATED',
        entityType: 'USER',
        description: 'Department Head and Finance Officer credentials provisioned with strict RBAC',
      },
    ];
    for (const log of auditLogs) {
      await AuditLog.create(log);
    }
    logger.info('Created Initial Governance Audit Logs');

    logger.info('====================================================');
    logger.info('SEEDING COMPLETED SUCCESSFULLY (MEAN STACK BACKEND)');
    logger.info('====================================================');
    logger.info('Demo Credentials:');
    logger.info('  1. ADMIN:            admin@budgetmonitor.gov.in     / Admin@1234');
    logger.info('  2. FINANCE OFFICER:  finance@budgetmonitor.gov.in   / Finance@1234');
    logger.info('  3. DEPT HEAD (PID):  head.pid@budgetmonitor.gov.in  / Dept@1234');
    logger.info('  4. DEPT HEAD (HSD):  head.hsd@budgetmonitor.gov.in  / Dept@1234');
    logger.info('  5. DEPT HEAD (EDU):  head.edu@budgetmonitor.gov.in  / Dept@1234');
    logger.info('====================================================');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error(`Seed error: ${error.message}`);
    process.exit(1);
  }
}

seed();
