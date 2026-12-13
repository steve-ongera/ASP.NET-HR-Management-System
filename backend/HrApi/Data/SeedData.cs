using HrApi.Models;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Data;

public static class SeedData
{
    // name, department, position, monthly salary
    static readonly (string, string, string, decimal)[] Staff =
    [
        ("Amina Otieno", "Finance", "Finance Manager", 180000),
        ("Brian Mwangi", "Finance", "Accountant", 95000),
        ("Cynthia Wanjiru", "Finance", "Payroll Officer", 80000),
        ("Daniel Kiprop", "IT", "IT Manager", 190000),
        ("Esther Njeri", "IT", "Software Developer", 130000),
        ("Faisal Ahmed", "IT", "Software Developer", 120000),
        ("Grace Achieng", "IT", "Support Technician", 65000),
        ("Hassan Omar", "Sales", "Sales Manager", 160000),
        ("Irene Chebet", "Sales", "Sales Executive", 70000),
        ("James Mutua", "Sales", "Sales Executive", 68000),
        ("Khadija Ali", "Sales", "Account Manager", 90000),
        ("Kevin Ouma", "Operations", "Operations Manager", 165000),
        ("Lilian Nyambura", "Operations", "Logistics Officer", 75000),
        ("Moses Barasa", "Operations", "Driver", 40000),
        ("Nancy Moraa", "Operations", "Office Administrator", 55000),
        ("Peter Kamau", "Operations", "Store Keeper", 48000),
        ("Ruth Atieno", "Marketing", "Marketing Manager", 155000),
        ("Samuel Kariuki", "Marketing", "Graphic Designer", 72000),
        ("Fatuma Said", "Marketing", "Content Officer", 68000),
        ("Victor Odhiambo", "Human Resources", "HR Officer", 85000),
        ("Zainab Hussein", "Human Resources", "Recruiter", 70000)
    ];

    // WARNING: deletes every row before adding sample data
    public static async Task RunAsync(AppDbContext db, string password)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlRawAsync(
            """TRUNCATE "Payrolls", "Attendances", "LeaveRequests", "Employees", "Users" RESTART IDENTITY CASCADE""");

        var today = DateOnly.FromDateTime(DateTime.Now);
        var from = new DateOnly(today.Year, today.Month, 1).AddMonths(-6);
        var random = new Random(42);

        var hash = BCrypt.Net.BCrypt.HashPassword(password);
        db.Users.AddRange(
            new User { FullName = "System Admin", Email = "admin@hr.local", PasswordHash = hash, Role = "Admin" },
            new User { FullName = "HR Officer", Email = "hr@hr.local", PasswordHash = hash, Role = "HR" });

        var employees = Staff.Select((s, i) => new Employee
        {
            FullName = s.Item1,
            Email = s.Item1.ToLower().Replace(' ', '.') + "@company.co.ke",
            Department = s.Item2,
            Position = s.Item3,
            BasicSalary = s.Item4,
            HireDate = from.AddMonths(-(i + 2))
        }).ToList();
        db.Employees.AddRange(employees);

        var leaves = new List<LeaveRequest>();
        void Leave(Employee e, string type, DateOnly start, string status) =>
            leaves.Add(new LeaveRequest
            {
                Employee = e, Type = type, StartDate = start, EndDate = start.AddDays(2),
                Reason = $"{type} leave", Status = status
            });

        for (var i = 0; i < employees.Count; i++)
        {
            var e = employees[i];
            Leave(e, new[] { "Annual", "Sick", "Unpaid" }[i % 3], from.AddDays(7 + i * 7), "Approved");
            if (i % 7 == 3) Leave(e, "Annual", from.AddDays(170), "Rejected");
            if (i < 3) Leave(e, "Annual", today.AddDays(-1), "Approved");
            else if (i < 8) Leave(e, "Annual", today.AddDays(10 + i), "Pending");
        }
        db.LeaveRequests.AddRange(leaves);

        // Attendance: weekdays, plus today so the dashboard has something to show
        for (var day = from; day <= today; day = day.AddDays(1))
        {
            var weekend = day.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;
            if (weekend && day != today) continue;

            foreach (var e in employees)
            {
                if (leaves.Any(l => l.Employee == e && l.Status == "Approved" &&
                                    l.StartDate <= day && l.EndDate >= day)) continue;

                var roll = random.Next(100);
                var status = roll < 5 ? "Absent" : roll < 15 ? "Late" : "Present";
                var arrival = status == "Late"
                    ? new TimeOnly(8, 30).AddMinutes(random.Next(60))
                    : new TimeOnly(7, 40).AddMinutes(random.Next(20));

                db.Attendances.Add(new Attendance
                {
                    Employee = e, Date = day, Status = status,
                    CheckIn = status == "Absent" ? null : arrival,
                    CheckOut = status == "Absent" ? null : new TimeOnly(17, 0).AddMinutes(random.Next(40))
                });
            }
        }

        // Payroll: older months Paid, last month Approved, this month Draft
        for (var back = 6; back >= 0; back--)
        {
            var first = new DateOnly(today.Year, today.Month, 1).AddMonths(-back);
            var days = DateTime.DaysInMonth(first.Year, first.Month);
            var last = first.AddDays(days - 1);

            for (var i = 0; i < employees.Count; i++)
            {
                var e = employees[i];
                var unpaidDays = leaves
                    .Where(l => l.Employee == e && l.Type == "Unpaid" && l.Status == "Approved")
                    .Sum(l => Math.Max(0,
                        Math.Min(l.EndDate.DayNumber, last.DayNumber) -
                        Math.Max(l.StartDate.DayNumber, first.DayNumber) + 1));
                var deductions = Math.Round(e.BasicSalary * unpaidDays / days, 2);
                decimal allowances = (i + back) % 4 * 2500;

                db.Payrolls.Add(new Payroll
                {
                    Employee = e, Year = first.Year, Month = first.Month,
                    BasicSalary = e.BasicSalary, Allowances = allowances, Deductions = deductions,
                    NetPay = e.BasicSalary + allowances - deductions,
                    Status = back >= 2 ? "Paid" : back == 1 ? "Approved" : "Draft"
                });
            }
        }

        await db.SaveChangesAsync();
        await tx.CommitAsync();
        Console.WriteLine($"Seeded {employees.Count} employees from {from} to {today}.");
    }
}
