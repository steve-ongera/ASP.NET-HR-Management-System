using System.ComponentModel.DataAnnotations;
using HrApi.Data;
using HrApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Controllers;

public record LeaveDto(
    int EmployeeId,
    [AllowedValues("Annual", "Sick", "Unpaid")] string Type,
    DateOnly StartDate,
    DateOnly EndDate,
    string? Reason);

public record LeaveStatusDto(
    [AllowedValues("Approved", "Rejected")] string Status);

[ApiController]
[Route("api/leave-requests")]
[Authorize(Roles = "Admin,HR")]
public class LeaveRequestsController(AppDbContext db) : ControllerBase
{
    // GET api/leave-requests?status=Pending
    [HttpGet]
    public async Task<IActionResult> GetAll(string? status)
    {
        var query = db.LeaveRequests.AsQueryable();
        if (!string.IsNullOrEmpty(status))
            query = query.Where(l => l.Status == status);

        var rows = await query
            .OrderByDescending(l => l.StartDate)
            .Select(l => new
            {
                l.Id, l.EmployeeId, EmployeeName = l.Employee!.FullName,
                l.Type, l.StartDate, l.EndDate, l.Reason, l.Status
            })
            .ToListAsync();

        return Ok(rows);
    }

    // POST api/leave-requests
    [HttpPost]
    public async Task<IActionResult> Create(LeaveDto dto)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == dto.EmployeeId && e.IsActive))
            return BadRequest(new { message = "Employee not found or inactive" });
        if (dto.EndDate < dto.StartDate)
            return BadRequest(new { message = "End date is before start date" });

        var overlaps = await db.LeaveRequests.AnyAsync(l =>
            l.EmployeeId == dto.EmployeeId && l.Status != "Rejected" &&
            l.StartDate <= dto.EndDate && l.EndDate >= dto.StartDate);
        if (overlaps)
            return Conflict(new { message = "Leave already exists for these dates" });

        var leave = new LeaveRequest
        {
            EmployeeId = dto.EmployeeId,
            Type = dto.Type,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            Reason = dto.Reason
        };
        db.LeaveRequests.Add(leave);
        await db.SaveChangesAsync();
        return Ok(leave);
    }

    // PUT api/leave-requests/1/status
    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, LeaveStatusDto dto)
    {
        var leave = await db.LeaveRequests.FindAsync(id);
        if (leave is null) return NotFound();
        if (leave.Status != "Pending")
            return Conflict(new { message = $"Request is already {leave.Status}" });

        leave.Status = dto.Status;
        await db.SaveChangesAsync();
        return Ok(leave);
    }
}
