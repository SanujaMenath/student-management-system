import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  careerApplicationTextSchema,
  MAX_CV_SIZE,
  validateCareerCv,
} from '../validations/careers.ts';

const validApplication = {
  full_name: '  Taylor Applicant  ',
  email: '  TAYLOR@EXAMPLE.COM ',
  phone: '  +1 555 123 4567 ',
  position: 'Teaching Assistant',
  cover_message: '  I am interested in supporting your learning community.  ',
};

function cvFile(name, size) {
  return { name, size };
}

describe('career application validation', () => {
  it('trims application text and normalizes email casing', () => {
    const result = careerApplicationTextSchema.safeParse(validApplication);

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.full_name, 'Taylor Applicant');
      assert.equal(result.data.email, 'taylor@example.com');
      assert.equal(result.data.phone, '+1 555 123 4567');
      assert.equal(
        result.data.cover_message,
        'I am interested in supporting your learning community.'
      );
    }
  });

  it('rejects invalid email, too-short name, and unsupported position', () => {
    const invalidCases = [
      { ...validApplication, full_name: 'A' },
      { ...validApplication, email: 'not-an-email' },
      { ...validApplication, position: 'Principal' },
    ];

    for (const application of invalidCases) {
      assert.equal(careerApplicationTextSchema.safeParse(application).success, false);
    }
  });

  it('requires a cover message of at least 20 characters', () => {
    const result = careerApplicationTextSchema.safeParse({
      ...validApplication,
      cover_message: 'Too short',
    });

    assert.equal(result.success, false);
  });

  it('accepts PDF, DOC, and DOCX CVs case-insensitively', () => {
    for (const fileName of ['resume.pdf', 'resume.DOC', 'resume.docx']) {
      assert.equal(validateCareerCv(cvFile(fileName, 1024)), null);
    }
  });

  it('allows a CV exactly at the maximum size', () => {
    assert.equal(
      validateCareerCv(cvFile('resume.pdf', MAX_CV_SIZE)),
      null
    );
  });

  it('rejects empty and oversized CV files', () => {
    assert.equal(
      validateCareerCv(cvFile('resume.pdf', 0)),
      'Select a valid CV file'
    );
    assert.equal(
      validateCareerCv(cvFile('resume.pdf', MAX_CV_SIZE + 1)),
      'CV must be 5 MB or smaller'
    );
  });

  it('rejects unsupported CV file extensions', () => {
    assert.equal(
      validateCareerCv(cvFile('resume.rtf', 1024)),
      'CV must be a PDF, DOC, or DOCX file'
    );
  });
});
