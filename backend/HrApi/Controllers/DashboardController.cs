using HrApi.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize(Roles = "Admin,HR")]
public class DashboardController(AppDbContext db) : ControllerBase
{
    // GET api/dashboard  (everything the dashboard page needs)
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var today = DateOnly.FromDateTime(DateTime.Now);
        var weekStart = today.AddDays(-6);
        var firstMonth = today.Year * 12 + today.Month - 5;

        var stats = new
        {
            TotalEmployees = await db.Employees.CountAsync(e => e.IsActive),
            PresentToday = await db.Attendances.CountAsync(
                a => a.Date == today && a.Status != "Absent"),
            OnLeaveToday = await db.LeaveRequests.CountAsync(
                l => l.Status == "Approved" && l.StartDate <= today && l.EndDate >= today),
            PendingLeave = await db.LeaveRequests.CountAsync(l => l.Status == "Pending"),
            PayrollThisMonth = await db.Payrolls
                .Where(p => p.Year == today.Year && p.Month == today.Month)
                .SumAsync(p => p.NetPay)
        };

        // Graph 1 and the summary table
        var departments = await db.Employees
            .Where(e => e.IsActive)
            .GroupBy(e => e.Department)
            .Select(g => new
            {
                Department = g.Key,
                Employees = g.Count(),
                TotalSalary = g.Sum(e => e.BasicSalary)
            })
            .OrderBy(x => x.Department)
            .ToListAsync();

        // Graph 2: attendance over the last 7 days
        var attendance = await db.Attendances
            .Where(a => a.Date >= weekStart && a.Date <= today)
            .GroupBy(a => a.Date)
            .Select(g => new
            {
                Date = g.Key,
                Present = g.Count(a => a.Status == "Present"),
                Late = g.Count(a => a.Status == "Late"),
                Absent = g.Count(a => a.Status == "Absent")
            })
            .OrderBy(x => x.Date)
            .ToListAsync();

        // Graph 3: net payroll over the last 6 months
        var payroll = await db.Payrolls
            .Where(p => p.Year * 12 + p.Month >= firstMonth)
            .GroupBy(p => new { p.Year, p.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Total = g.Sum(p => p.NetPay) })
            .OrderBy(x => x.Year).ThenBy(x => x.Month)
            .ToListAsync();

        return Ok(new { stats, departments, attendance, payroll });
    }
}
