using System.ComponentModel.DataAnnotations;
using HrApi.Data;
using HrApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Controllers;

public record GenerateDto(
    [Range(2000, 2100)] int Year,
    [Range(1, 12)] int Month);

public record AdjustDto(
    [Range(0, 100_000_000)] decimal Allowances,
    [Range(0, 100_000_000)] decimal Deductions);

public record PayrollStatusDto(
    [AllowedValues("Approved", "Paid")] string Status);

[ApiController]
[Route("api/payroll")]
[Authorize(Roles = "Admin,HR")]
public class PayrollController(AppDbContext db) : ControllerBase
{
    // GET api/payroll?year=2026&month=12
    [HttpGet]
    public async Task<IActionResult> GetMonth(int year, int month)
    {
        var rows = await db.Payrolls
            .Where(p => p.Year == year && p.Month == month)
            .OrderBy(p => p.Employee!.FullName)
            .Select(p => new
            {
                p.Id, p.EmployeeId, EmployeeName = p.Employee!.FullName,
                p.Employee!.Department, p.Year, p.Month, p.BasicSalary,
                p.Allowances, p.Deductions, p.NetPay, p.Status
            })
            .ToListAsync();

        return Ok(rows);
    }

    // POST api/payroll/generate  (creates drafts for employees who don't have one)
    [HttpPost("generate")]
    public async Task<IActionResult> Generate(GenerateDto dto)
    {
        var daysInMonth = DateTime.DaysInMonth(dto.Year, dto.Month);
        var first = new DateOnly(dto.Year, dto.Month, 1);
        var last = new DateOnly(dto.Year, dto.Month, daysInMonth);

        var employees = await db.Employees
            .Where(e => e.IsActive && e.HireDate <= last)
            .Where(e => !db.Payrolls.Any(p =>
                p.EmployeeId == e.Id && p.Year == dto.Year && p.Month == dto.Month))
            .ToListAsync();

        var unpaid = await db.LeaveRequests
            .Where(l => l.Type == "Unpaid" && l.Status == "Approved" &&
                        l.StartDate <= last && l.EndDate >= first)
            .ToListAsync();

        foreach (var e in employees)
        {
            // Count only the leave days that fall inside this month
            var days = unpaid
                .Where(l => l.EmployeeId == e.Id)
                .Sum(l =>
                {
                    var from = l.StartDate > first ? l.StartDate : first;
                    var to = l.EndDate < last ? l.EndDate : last;
                    return to.DayNumber - from.DayNumber + 1;
                });

            var deduction = Math.Round(e.BasicSalary * days / daysInMonth, 2);

            db.Payrolls.Add(new Payroll
            {
                EmployeeId = e.Id,
                Year = dto.Year,
                Month = dto.Month,
                BasicSalary = e.BasicSalary,
                Deductions = deduction,
                NetPay = e.BasicSalary - deduction
            });
        }

        await db.SaveChangesAsync();
        return Ok(new { created = employees.Count });
    }

    // PUT api/payroll/1  (change amounts while still a draft)
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Adjust(int id, AdjustDto dto)
    {
        var p = await db.Payrolls.FindAsync(id);
        if (p is null) return NotFound();
        if (p.Status != "Draft")
            return Conflict(new { message = "Only drafts can be changed" });

        var net = p.BasicSalary + dto.Allowances - dto.Deductions;
        if (net < 0)
            return BadRequest(new { message = "Net pay cannot be negative" });

        p.Allowances = dto.Allowances;
        p.Deductions = dto.Deductions;
        p.NetPay = net;
        await db.SaveChangesAsync();
        return Ok(p);
    }

    // PUT api/payroll/1/status  (Draft -> Approved -> Paid, Admin only)
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, PayrollStatusDto dto)
    {
        var p = await db.Payrolls.FindAsync(id);
        if (p is null) return NotFound();

        var required = dto.Status == "Approved" ? "Draft" : "Approved";
        if (p.Status != required)
            return Conflict(new { message = $"Payroll must be {required} first" });

        p.Status = dto.Status;
        await db.SaveChangesAsync();
        return Ok(p);
    }

    // DELETE api/payroll/1  (remove a draft so it can be generated again)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteDraft(int id)
    {
        var p = await db.Payrolls.FindAsync(id);
        if (p is null) return NotFound();
        if (p.Status != "Draft")
            return Conflict(new { message = "Only drafts can be deleted" });

        db.Payrolls.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }
}