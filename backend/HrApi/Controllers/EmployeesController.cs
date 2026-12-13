using System.ComponentModel.DataAnnotations;
using HrApi.Data;
using HrApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Controllers;

// What the client is allowed to send (no Id or IsActive)
public record EmployeeDto(
    [Required] string FullName,
    [Required, EmailAddress] string Email,
    [Required] string Department,
    [Required] string Position,
    [Range(0, 100_000_000)] decimal BasicSalary,
    DateOnly HireDate);

[ApiController]
[Route("api/employees")]
[Authorize(Roles = "Admin,HR")]
public class EmployeesController(AppDbContext db) : ControllerBase
{
    // GET api/employees?search=jane&includeInactive=true
    [HttpGet]
    public async Task<IActionResult> GetAll(string? search, bool includeInactive = false)
    {
        var query = db.Employees.AsNoTracking();

        if (!includeInactive)
            query = query.Where(e => e.IsActive);

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(e =>
                EF.Functions.ILike(e.FullName, $"%{search}%") ||
                EF.Functions.ILike(e.Department, $"%{search}%"));

        return Ok(await query.OrderBy(e => e.FullName).ToListAsync());
    }

    // GET api/employees/5
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetOne(int id)
    {
        var employee = await db.Employees.FindAsync(id);
        return employee is null ? NotFound() : Ok(employee);
    }

    // POST api/employees
    [HttpPost]
    public async Task<IActionResult> Create(EmployeeDto dto)
    {
        var email = dto.Email.Trim().ToLower();
        if (await db.Employees.AnyAsync(e => e.Email == email))
            return Conflict(new { message = "Email already in use" });

        var employee = new Employee
        {
            FullName = dto.FullName.Trim(),
            Email = email,
            Department = dto.Department.Trim(),
            Position = dto.Position.Trim(),
            BasicSalary = dto.BasicSalary,
            HireDate = dto.HireDate
        };
        db.Employees.Add(employee);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetOne), new { id = employee.Id }, employee);
    }

    // PUT api/employees/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, EmployeeDto dto)
    {
        var employee = await db.Employees.FindAsync(id);
        if (employee is null) return NotFound();

        var email = dto.Email.Trim().ToLower();
        if (await db.Employees.AnyAsync(e => e.Email == email && e.Id != id))
            return Conflict(new { message = "Email already in use" });

        employee.FullName = dto.FullName.Trim();
        employee.Email = email;
        employee.Department = dto.Department.Trim();
        employee.Position = dto.Position.Trim();
        employee.BasicSalary = dto.BasicSalary;
        employee.HireDate = dto.HireDate;

        await db.SaveChangesAsync();
        return Ok(employee);
    }

    // DELETE api/employees/5  (deactivates, so payroll history is kept)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Deactivate(int id)
    {
        var employee = await db.Employees.FindAsync(id);
        if (employee is null) return NotFound();

        employee.IsActive = false;
        await db.SaveChangesAsync();
        return NoContent();
    }
}