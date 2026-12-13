using HrApi.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize(Roles = "Admin,HR")]
public class ReportsController(AppDbContext db) : ControllerBase
{
    // GET api/reports?year=2026
    [HttpGet]
    public async Task<IActionResult> Get(int? year)
    {
        var y = year ?? DateTime.Now.Year;
        if (y < 2000 || y > 2100) return BadRequest(new { message = "Invalid year" });

        var start = new DateOnly(y, 1, 1);
        var end = new DateOnly(y, 12, 31);

        var payrollByDepartment = await db.Payrolls
            .Where(p => p.Year == y)
            .GroupBy(p => p.Employee!.Department)
            .Select(g => new { Department = g.Key, Total = g.Sum(p => p.NetPay) })
            .ToListAsync();

        var leaveByType = await db.LeaveRequests
            .Where(l => l.Status == "Approved" && l.StartDate >= start && l.StartDate <= end)
            .GroupBy(l => l.Type)
            .Select(g => new { Type = g.Key, Count = g.Count() })
            .ToListAsync();

        var attendanceByStatus = await db.Attendances
            .Where(a => a.Date >= start && a.Date <= end)
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        return Ok(new { year = y, payrollByDepartment, leaveByType, attendanceByStatus });
    }
}
