using System.ComponentModel.DataAnnotations;
using HrApi.Data;
using HrApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Controllers;

public record AttendanceDto(
    int EmployeeId,
    DateOnly Date,
    TimeOnly? CheckIn,
    TimeOnly? CheckOut,
    [AllowedValues("Present", "Absent", "Late")] string Status);

[ApiController]
[Route("api/attendance")]
[Authorize(Roles = "Admin,HR")]
public class AttendanceController(AppDbContext db) : ControllerBase
{
    // GET api/attendance?date=2026-12-14   (defaults to today)
    [HttpGet]
    public async Task<IActionResult> GetByDate(DateOnly? date)
    {
        var day = date ?? DateOnly.FromDateTime(DateTime.Now);

        var rows = await db.Attendances
            .Where(a => a.Date == day)
            .OrderBy(a => a.Employee!.FullName)
            .Select(a => new
            {
                a.Id, a.EmployeeId, EmployeeName = a.Employee!.FullName,
                a.Date, a.CheckIn, a.CheckOut, a.Status
            })
            .ToListAsync();

        return Ok(rows);
    }

    // POST api/attendance  (adds the record, or updates it if that day exists)
    [HttpPost]
    public async Task<IActionResult> Mark(AttendanceDto dto)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == dto.EmployeeId && e.IsActive))
            return BadRequest(new { message = "Employee not found or inactive" });
        if (dto.CheckOut < dto.CheckIn)
            return BadRequest(new { message = "Check-out is before check-in" });

        var record = await db.Attendances.FirstOrDefaultAsync(
            a => a.EmployeeId == dto.EmployeeId && a.Date == dto.Date);

        if (record is null)
        {
            record = new Attendance { EmployeeId = dto.EmployeeId, Date = dto.Date };
            db.Attendances.Add(record);
        }

        record.CheckIn = dto.CheckIn;
        record.CheckOut = dto.CheckOut;
        record.Status = dto.Status;

        await db.SaveChangesAsync();
        return Ok(record);
    }
}
