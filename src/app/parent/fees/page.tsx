import { AlertCircle, CalendarDays, CheckCircle2, Clock3, Wallet } from 'lucide-react';
import { redirect } from 'next/navigation';
import {
  formatLKR,
  formatPaymentMethod,
  getInvoiceDisplayStatus,
  toISODate,
} from '@/lib/fees';
import { createClient } from '@/lib/supabase/server';
import ParentFeePaymentReturn from './ParentFeePaymentReturn';
import ParentInvoicePaymentButton from './ParentInvoicePaymentButton';

interface ParentFeesPageProps {
  searchParams: Promise<{
    status?: string;
    session_id?: string;
    invoice_no?: string;
  }>;
}

function formatDate(date: string | null): string {
  if (!date) return '—';
  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getStatusClasses(status: string): string {
  switch (status) {
    case 'paid':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'overdue':
      return 'border-red-200 bg-red-50 text-red-700';
    case 'pending':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'failed':
      return 'border-red-200 bg-red-50 text-red-700';
    case 'refunded':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    default:
      return 'border-[#D8E4DF] bg-[#F5F8F7] text-[#6B7280]';
  }
}

export default async function ParentFeesPage({
  searchParams,
}: ParentFeesPageProps) {
  const queryParams = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login?redirectedFrom=%2Fparent%2Ffees');
  }

  const { data: students, error: studentsError } = await supabase
    .from('students')
    .select('id, admission_number, first_name, last_name')
    .eq('parent_id', user.id)
    .order('first_name', { ascending: true });

  if (studentsError) {
    console.error('Failed to load parent-linked students for fees:', studentsError.message);
    return (
      <div
        role="alert"
        className="flex items-center gap-3 rounded-[12px] border border-red-200 bg-red-50 p-4 text-[14px] text-red-700"
      >
        <AlertCircle className="h-5 w-5 shrink-0" />
        We could not load your linked students. Please try again later.
      </div>
    );
  }

  const studentRows = students ?? [];
  const studentIds = studentRows.map((student) => student.id);
  let invoices: Array<{
    id: string;
    invoice_number: string;
    student_id: string;
    term: string;
    billing_month: string;
    amount: number;
    amount_paid: number;
    due_date: string;
    status: 'pending' | 'paid' | 'failed' | 'refunded';
    paid_at: string | null;
  }> = [];
  let payments: Array<{
    id: string;
    invoice_id: string;
    amount: number;
    status: 'pending' | 'paid' | 'failed' | 'refunded';
    payment_method: string | null;
    reference_no: string | null;
    paid_at: string | null;
    created_at: string;
  }> = [];
  let invoicesError: string | null = null;
  let paymentsError: string | null = null;

  if (studentIds.length > 0) {
    const { data, error } = await supabase
      .from('fee_invoices')
      .select(
        'id, invoice_number, student_id, term, billing_month, amount, amount_paid, due_date, status, paid_at'
      )
      .in('student_id', studentIds)
      .order('due_date', { ascending: false });

    if (error) {
      console.error('Failed to load parent fee invoices:', error.message);
      invoicesError = 'We could not load your invoices. Please try again later.';
    } else {
      invoices = data ?? [];
    }

    const invoiceIds = invoices.map((invoice) => invoice.id);
    if (!invoicesError && invoiceIds.length > 0) {
      const { data: paymentRows, error: paymentQueryError } = await supabase
        .from('payments')
        .select(
          'id, invoice_id, amount, status, payment_method, reference_no, paid_at, created_at'
        )
        .in('invoice_id', invoiceIds)
        .order('paid_at', { ascending: false, nullsFirst: false });

      if (paymentQueryError) {
        console.error('Failed to load parent payment history:', paymentQueryError.message);
        paymentsError = 'Payment history is temporarily unavailable.';
      } else {
        payments = paymentRows ?? [];
      }
    }
  }

  const today = toISODate();
  const getBalance = (invoice: (typeof invoices)[number]) =>
    Math.max(0, Number(invoice.amount) - Number(invoice.amount_paid));
  const outstanding = invoices.reduce(
    (total, invoice) =>
      invoice.status === 'paid' || invoice.status === 'refunded'
        ? total
        : total + getBalance(invoice),
    0
  );
  const paid = invoices.reduce(
    (total, invoice) => total + Number(invoice.amount_paid || 0),
    0
  );
  const overdue = invoices.reduce(
    (total, invoice) =>
      invoice.status === 'pending' && invoice.due_date < today
        ? total + getBalance(invoice)
        : total,
    0
  );

  return (
    <div className="space-y-8 font-sans text-[#374151]">
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#187055]">
          PARENT PORTAL
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#082F27]">
          Fees &amp; payments
        </h1>
        <p className="mt-1 text-[14px] text-[#6B7280]">
          Review your children&apos;s invoices and payment history.
        </p>
      </div>

      <ParentFeePaymentReturn
        status={queryParams.status}
        sessionId={queryParams.session_id}
        invoiceNumber={queryParams.invoice_no}
      />

      {!invoicesError && (
        <section
          aria-label="Fee summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {[
            {
              label: 'Total Outstanding',
              amount: outstanding,
              icon: Wallet,
              iconClasses: 'bg-[#F5F8F7] text-[#187055]',
            },
            {
              label: 'Paid',
              amount: paid,
              icon: CheckCircle2,
              iconClasses: 'bg-emerald-50 text-emerald-700',
            },
            {
              label: 'Overdue',
              amount: overdue,
              icon: Clock3,
              iconClasses: 'bg-red-50 text-red-700',
            },
          ].map((summary) => {
            const Icon = summary.icon;
            return (
              <div
                key={summary.label}
                className="rounded-[16px] border border-[#D8E4DF] bg-white p-5"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-[12px] ${summary.iconClasses}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-[13px] font-medium text-[#6B7280]">
                  {summary.label}
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#082F27]">
                  {formatLKR(summary.amount)}
                </p>
              </div>
            );
          })}
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-[#187055]" />
          <h2 className="text-xl font-semibold text-[#082F27]">
            Invoices
          </h2>
        </div>

        {paymentsError && (
          <p
            role="alert"
            className="rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800"
          >
            {paymentsError}
          </p>
        )}

        {invoicesError ? (
          <div
            role="alert"
            className="rounded-[12px] border border-red-200 bg-red-50 p-4 text-[14px] text-red-700"
          >
            {invoicesError}
          </div>
        ) : studentRows.length === 0 ? (
          <div className="rounded-[16px] border border-[#D8E4DF] bg-white p-6 text-[14px] text-[#6B7280]">
            No students are linked to your account yet. Contact the institute
            office if you think this is incorrect.
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-[16px] border border-[#D8E4DF] bg-white p-6 text-[14px] text-[#6B7280]">
            No fee invoices are available for your linked students.
          </div>
        ) : (
          <div className="space-y-4">
            {invoices.map((invoice) => {
              const student = studentRows.find(
                (row) => row.id === invoice.student_id
              );
              const studentName = student
                ? `${student.first_name} ${student.last_name}`.trim()
                : 'Student';
              const displayStatus = getInvoiceDisplayStatus(invoice, today);
              const balance = getBalance(invoice);
              const invoicePayments = payments.filter(
                (payment) => payment.invoice_id === invoice.id
              );

              return (
                <article
                  key={invoice.id}
                  className="rounded-[16px] border border-[#D8E4DF] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[16px] font-semibold text-[#111827]">
                          Invoice {invoice.invoice_number}
                        </h3>
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${getStatusClasses(displayStatus)}`}
                        >
                          {displayStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-[14px] font-medium text-[#374151]">
                        {studentName}
                      </p>
                      <p className="mt-1 text-[13px] text-[#6B7280]">
                        {invoice.term} · {invoice.billing_month}
                      </p>

                      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-[13px] sm:max-w-lg">
                        <div>
                          <dt className="text-[#6B7280]">Due date</dt>
                          <dd className="mt-0.5 font-medium text-[#374151]">
                            {formatDate(invoice.due_date)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#6B7280]">Invoice total</dt>
                          <dd className="mt-0.5 font-medium text-[#374151]">
                            {formatLKR(invoice.amount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#6B7280]">Amount paid</dt>
                          <dd className="mt-0.5 font-medium text-[#374151]">
                            {formatLKR(invoice.amount_paid)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#6B7280]">Balance due</dt>
                          <dd className="mt-0.5 font-semibold text-[#082F27]">
                            {formatLKR(balance)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {invoice.status === 'pending' && balance > 0 && student && (
                      <ParentInvoicePaymentButton
                        invoiceId={invoice.id}
                        invoiceNumber={invoice.invoice_number}
                        studentName={studentName}
                        admissionNumber={student.admission_number}
                        billingMonth={invoice.billing_month}
                      />
                    )}
                  </div>

                  {invoicePayments.length > 0 && (
                    <div className="mt-5 border-t border-[#E5E7EB] pt-4">
                      <h4 className="text-[13px] font-semibold text-[#374151]">
                        Payment history
                      </h4>
                      <ul className="mt-2 space-y-2">
                        {invoicePayments.map((payment) => (
                          <li
                            key={payment.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-[12px]"
                          >
                            <span className="text-[#6B7280]">
                              {formatDate(payment.paid_at ?? payment.created_at)} ·{' '}
                              {formatPaymentMethod(payment.payment_method)} ·{' '}
                              <span className="capitalize">{payment.status}</span>
                              {payment.reference_no
                                ? ` · Ref ${payment.reference_no}`
                                : ''}
                            </span>
                            <span className="font-semibold text-[#374151]">
                              {formatLKR(payment.amount)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
