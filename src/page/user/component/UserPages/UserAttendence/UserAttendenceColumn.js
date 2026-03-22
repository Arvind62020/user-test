"use client";

const formatTimeWithMeridiem = (value) => {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return "-";
  }

  const [hourStr, minute] = value.split(":");
  const hour = Number(hourStr);
  if (Number.isNaN(hour) || hour < 0 || hour > 23) {
    return value;
  }

  const meridiem = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, "0")}:${minute} ${meridiem}`;
};

export default function UserAttendenceColumn({ attendance }) {
  if (!attendance?.length) {
    return <p>No attendance records found.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2 sm:hidden">
        {attendance.map((item) => (
          <article key={item.date} className="rounded border p-3 text-sm">
            <p className="font-medium">{item.date || "-"}</p>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
              <p className="text-gray-600">In</p>
              <p>{formatTimeWithMeridiem(item.intime)}</p>
              <p className="text-gray-600">Out</p>
              <p>{formatTimeWithMeridiem(item.outtime)}</p>
              <p className="text-gray-600">Overtime</p>
              <p>{item.overtime || "00:00"}</p>
              <p className="text-gray-600">Weekoff</p>
              <p>{item.weekoff ? "Yes" : "No"}</p>
              <p className="text-gray-600">Leave</p>
              <p>{item.leave ? "Yes" : "No"}</p>
              <p className="text-gray-600">Site</p>
              <p>{item.siteId || "-"}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded border sm:block">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-3 py-2 text-left">Date</th>
              <th className="px-3 py-2 text-left">In time</th>
              <th className="px-3 py-2 text-left">Out time</th>
              <th className="px-3 py-2 text-left">Overtime</th>
              <th className="px-3 py-2 text-left">Weekoff</th>
              <th className="px-3 py-2 text-left">Leave</th>
              <th className="px-3 py-2 text-left">Site</th>
            </tr>
          </thead>
          <tbody>
            {attendance.map((item) => (
              <tr key={item.date} className="border-t">
                <td className="px-3 py-2">{item.date || "-"}</td>
                <td className="px-3 py-2">{formatTimeWithMeridiem(item.intime)}</td>
                <td className="px-3 py-2">{formatTimeWithMeridiem(item.outtime)}</td>
                <td className="px-3 py-2">{item.overtime || "00:00"}</td>
                <td className="px-3 py-2">{item.weekoff ? "Yes" : "No"}</td>
                <td className="px-3 py-2">{item.leave ? "Yes" : "No"}</td>
                <td className="px-3 py-2">{item.siteId || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
