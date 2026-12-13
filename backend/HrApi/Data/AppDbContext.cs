using HrApi.Models;
using Microsoft.EntityFrameworkCore;

namespace HrApi.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<Attendance> Attendances => Set<Attendance>();
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();
    public DbSet<Payroll> Payrolls => Set<Payroll>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        // Unique indexes stop duplicate records
        b.Entity<User>().HasIndex(x => x.Email).IsUnique();
        b.Entity<Employee>().HasIndex(x => x.Email).IsUnique();
        b.Entity<Attendance>().HasIndex(x => new { x.EmployeeId, x.Date }).IsUnique();
        b.Entity<Payroll>().HasIndex(x => new { x.EmployeeId, x.Year, x.Month }).IsUnique();
    }
}
