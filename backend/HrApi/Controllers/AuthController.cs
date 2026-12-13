using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using HrApi.Data;
using HrApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace HrApi.Controllers;

public record LoginDto(string Email, string Password);
public record NewHrDto(string FullName, string Email, string Password);

[ApiController]
[Route("api/auth")]
public class AuthController(AppDbContext db, IConfiguration config) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower());
        if (user is null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return Unauthorized(new { message = "Wrong email or password" });

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));
        var token = new JwtSecurityToken(
            claims:
            [
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Role, user.Role)
            ],
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

        return Ok(new
        {
            token = new JwtSecurityTokenHandler().WriteToken(token),
            user.FullName,
            user.Role
        });
    }

    // Only an Admin can create HR accounts
    [Authorize(Roles = "Admin")]
    [HttpPost("hr-users")]
    public async Task<IActionResult> CreateHr(NewHrDto dto)
    {
        var email = dto.Email.ToLower();
        if (dto.Password.Length < 8)
            return BadRequest(new { message = "Password needs at least 8 characters" });
        if (await db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { message = "Email already in use" });

        var user = new User
        {
            FullName = dto.FullName,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = "HR"
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return Ok(new { user.Id, user.FullName, user.Email, user.Role });
    }
}
