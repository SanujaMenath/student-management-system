import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import {
  REPORT_TYPES,
} from '../reports.ts';
import {
  createAdmissionReport,
  createFeeReport,
  createReportCsv,
  getReportCsvFilename,
  getReportDateBounds,
  getReportPdfFilename,
  createSnapshotReport,
} from '../report-calculations.ts';
import {
  isAuthorizedReportRole,
  validateReportRequest,
} from '../validations/reports.ts';

describe('admin report request validation', () => {
  it('exposes the supported report types', () => {
    assert.deepEqual(
      REPORT_TYPES.map(({ value }) => value),
      ['enrollment', 'admission', 'fee', 'outstanding', 'attendance', 'capacity']
    );
  });

  it('accepts a valid date-range report and normalizes its request shape', () => {
    assert.deepEqual(
      validateReportRequest({
        reportType: 'fee',
        filters: {
          fromDate: '2026-04-01',
          toDate: '2026-04-30',
          classId: 3,
        },
      }),
      {
        success: true,
        data: {
          reportType: 'fee',
          filters: {
            fromDate: '2026-04-01',
            toDate: '2026-04-30',
            classId: 3,
          },
        },
      }
    );
  });

  it('accepts snapshot reports without dates and rejects dates on snapshots', () => {
    assert.deepEqual(
      validateReportRequest({
        reportType: 'enrollment',
        filters: { classId: 2 },
      }),
      {
        success: true,
        data: { reportType: 'enrollment', filters: { classId: 2 } },
      }
    );
    assert.equal(
      validateReportRequest({
        reportType: 'capacity',
        filters: { fromDate: '2026-01-01' },
      }).success,
      false
    );
  });

  it('rejects invalid report types, dates, date order, and class IDs', () => {
    const invalidRequests = [
      { reportType: 'unknown', filters: {} },
      {
        reportType: 'fee',
        filters: { fromDate: '2026-02-30', toDate: '2026-03-01' },
      },
      {
        reportType: 'fee',
        filters: { fromDate: '2026-04-02', toDate: '2026-04-01' },
      },
      {
        reportType: 'capacity',
        filters: { classId: 0 },
      },
      {
        reportType: 'admission',
        filters: {
          fromDate: '2026-04-01',
          toDate: '2026-04-30',
          classId: 1,
        },
      },
    ];

    for (const request of invalidRequests) {
      assert.equal(validateReportRequest(request).success, false);
    }
    assert.equal(validateReportRequest(null).success, false);
  });

  it('authorizes only the admin role', () => {
    assert.equal(isAuthorizedReportRole('admin'), true);
    assert.equal(isAuthorizedReportRole('staff'), false);
    assert.equal(isAuthorizedReportRole(null), false);
  });
});

describe('admin report calculations and exports', () => {
  it('uses inclusive date ranges with an exclusive next-day upper bound', () => {
    assert.deepEqual(getReportDateBounds('2026-04-01', '2026-04-30'), {
      fromInclusive: '2026-04-01T00:00:00.000Z',
      toExclusive: '2026-05-01T00:00:00.000Z',
    });
  });

  it('calculates billed, collected, outstanding, overdue, and monthly fee trends', () => {
    const report = createFeeReport(
      {
        reportType: 'fee',
        filters: { fromDate: '2026-01-01', toDate: '2026-02-28' },
      },
      [
        { amount: 100, amount_paid: 60, due_date: '2026-02-01', paid_at: null },
        { amount: 50, amount_paid: 70, due_date: '2026-03-01', paid_at: null },
      ],
      [
        { amount: 100, amount_paid: 40, due_date: '2026-02-01', paid_at: '2026-01-15T00:00:00.000Z' },
        { amount: 50, amount_paid: 25, due_date: '2026-03-01', paid_at: '2026-02-10T00:00:00.000Z' },
      ]
    );

    assert.deepEqual(
      report.summary.map(({ key, value }) => [key, value]),
      [
        ['billed', 150],
        ['collected', 65],
        ['outstanding', 40],
      ]
    );
    assert.deepEqual(report.trend, [
      { label: '2026-01', value: 40 },
      { label: '2026-02', value: 25 },
    ]);

    const outstanding = createFeeReport(
      {
        reportType: 'outstanding',
        filters: { fromDate: '2026-01-01', toDate: '2026-02-28' },
      },
      [
        { amount: 100, amount_paid: 60, due_date: '2026-02-01', paid_at: null },
        { amount: 50, amount_paid: 70, due_date: '2026-03-01', paid_at: null },
      ],
      []
    );
    assert.deepEqual(
      outstanding.summary.map(({ key, value }) => [key, value]),
      [
        ['outstanding', 40],
        ['overdue', 40],
        ['overdueInvoices', 1],
      ]
    );
  });

  it('summarizes admission statuses and sorts monthly trends chronologically', () => {
    const report = createAdmissionReport(
      {
        reportType: 'admission',
        filters: { fromDate: '2026-01-01', toDate: '2026-03-31' },
      },
      [
        { status: 'Approved', created_at: '2026-03-05T00:00:00.000Z' },
        { status: 'Pending Review', created_at: '2026-01-10T00:00:00.000Z' },
        { status: 'Rejected', created_at: '2026-03-12T00:00:00.000Z' },
      ]
    );

    assert.deepEqual(
      report.summary.map(({ key, value }) => [key, value]),
      [
        ['applications', 3],
        ['approved', 1],
        ['pendingReview', 1],
        ['interviewScheduled', 0],
        ['rejected', 1],
      ]
    );
    assert.deepEqual(report.trend, [
      { label: '2026-01', value: 1 },
      { label: '2026-03', value: 2 },
    ]);
  });

  it('counts enrollment by class and calculates capacity utilization', () => {
    const report = createSnapshotReport(
      { reportType: 'enrollment', filters: {} },
      [
        { id: 1, name: 'Bluebirds', capacity: 10 },
        { id: 2, name: 'Robins', capacity: 5 },
      ],
      [
        { class_id: 1 },
        { class_id: 1 },
        { class_id: 2 },
        { class_id: null },
        { class_id: 99 },
      ]
    );

    assert.deepEqual(
      report.summary.map(({ key, value }) => [key, value]),
      [
        ['classes', 2],
        ['capacity', 15],
        ['enrolled', 3],
        ['availableSeats', 12],
        ['utilization', 20],
      ]
    );
    assert.deepEqual(report.trend, [
      { label: 'Bluebirds', value: 2 },
      { label: 'Robins', value: 1 },
    ]);
  });

  it('quotes CSV values, prevents formula injection, and creates export filenames', () => {
    const report = {
      reportType: 'fee',
      filters: { fromDate: '2026-04-01', toDate: '2026-04-30' },
      summary: [
        { key: 'name', label: '=HYPERLINK("bad")', value: 12, format: 'count' },
      ],
      trend: [{ label: 'Class, A', value: 12 }],
    };
    const csv = createReportCsv(report);

    assert.equal(csv.charCodeAt(0), 0xfeff);
    assert.match(csv, /"'=HYPERLINK\(""bad""\)"/);
    assert.match(csv, /"Class, A"/);
    assert.equal(
      getReportCsvFilename(report),
      'fee-report-2026-04-01_to_2026-04-30.csv'
    );
    assert.equal(
      getReportPdfFilename({
        reportType: 'capacity',
        filters: {},
        summary: [],
        trend: [],
      }),
      'capacity-report-current.pdf'
    );
  });
});
