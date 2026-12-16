"use client";

import { useState } from "react";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";

interface NetIncomeFilterProps {
  from: string;
  to: string;
  group: "day" | "week" | "month";
}

/** Custom date range (Jalali calendar) and grouping form for the net-income report. */
export function NetIncomeFilter({ from, to, group }: NetIncomeFilterProps) {
  const [fromDate, setFromDate] = useState(from);
  const [toDate, setToDate] = useState(to);
  const [groupValue, setGroupValue] = useState(group);

  return (
    <form method="get" action="/admin/accounting/reports" className="mt-4 flex flex-wrap items-end gap-3">
      <input type="hidden" name="irange" value="custom" />
      <div className="field">
        <label htmlFor="ni-from" className="label">از تاریخ</label>
        <JalaliDatePicker id="ni-from" value={fromDate} onChange={setFromDate} className="min-w-[11rem]" />
        <input type="hidden" name="from" value={fromDate} />
      </div>
      <div className="field">
        <label htmlFor="ni-to" className="label">تا تاریخ</label>
        <JalaliDatePicker id="ni-to" value={toDate} onChange={setToDate} className="min-w-[11rem]" />
        <input type="hidden" name="to" value={toDate} />
      </div>
      <div className="field">
        <label htmlFor="ni-group" className="label">نمایش به تفکیک</label>
        <select
          id="ni-group"
          name="group"
          value={groupValue}
          onChange={(event) => setGroupValue(event.target.value as "day" | "week" | "month")}
          className="select"
        >
          <option value="day">روزانه</option>
          <option value="week">هفتگی</option>
          <option value="month">ماهانه</option>
        </select>
      </div>
      <button type="submit" className="btn btn-primary btn-sm">
        نمایش گزارش
      </button>
    </form>
  );
}
