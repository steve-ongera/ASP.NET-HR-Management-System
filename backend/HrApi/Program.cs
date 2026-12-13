using System.Text;
using HrApi.Data;
using HrApi.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;

// 1. Register services
builder.Services.AddControllers();
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseNpgsql(config.GetConnectionString("Default")));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o => o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = false,
        ValidateAudience = false,
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(config["Jwt:Key"]!))
    });
builder.Services.AddAuthorization();

// Allow the React dev server to call this API
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

// "dotnet run -- --seed" wipes the database, loads sample data, then exits
if (args.Contains("--seed"))
{
    if (!app.Environment.IsDevelopment())
        throw new InvalidOperationException("Seeding is only allowed in Development");

    using var seedScope = app.Services.CreateScope();
    await SeedData.RunAsync(
        seedScope.ServiceProvider.GetRequiredService<AppDbContext>(),
        config["Seed:AdminPassword"]
            ?? throw new InvalidOperationException("Set Seed:AdminPassword first"));
    return;
}

// 2. Create the first admin, once the Users table exists
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var password = config["Seed:AdminPassword"];
    if (!EF.IsDesignTime && password is not null && !db.Users.Any())
    {
        db.Users.Add(new User
        {
            FullName = "System Admin",
            Email = "admin@hr.local",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = "Admin"
        });
        db.SaveChanges();
    }
}

// 3. Request pipeline (order matters)
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
