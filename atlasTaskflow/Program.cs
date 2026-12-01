
using atlasTaskflow.Data;
using atlasTaskflow.Models;
using atlasTaskflow.Security;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace atlasTaskflow
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Database connection
            var connectionString = builder.Configuration
                .GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException(
                    "Connection string 'DefaultConnection' not found.");

            builder.Services.AddDbContext<ApplicationDbContext>(options =>
                options.UseSqlServer(connectionString));

            builder.Services.AddDatabaseDeveloperPageExceptionFilter();

            // Identity configuration
            builder.Services
                .AddDefaultIdentity<ApplicationUser>(options =>
                {
                    options.SignIn.RequireConfirmedAccount = false;
                })
                .AddRoles<IdentityRole>()
                .AddEntityFrameworkStores<ApplicationDbContext>();

            builder.Services.AddScoped<
                IUserClaimsPrincipalFactory<ApplicationUser>,
                ApplicationUserClaimsPrincipalFactory>();

            // Authorization policies
            builder.Services.AddAuthorization(options =>
            {
                options.AddPolicy("AdminOnly",
                    policy => policy.RequireRole("Admin"));

                options.AddPolicy("InstructorOnly",
                    policy => policy.RequireRole("Instructor"));

                options.AddPolicy("StudentOnly",
                    policy => policy.RequireRole("Student"));
            });

            builder.Services.AddControllersWithViews();

            var app = builder.Build();

            // Create/update the local database and seed only the administrator.
            await SeedAdminAsync(app.Services);

            // HTTP request pipeline
            if (app.Environment.IsDevelopment())
            {
                app.UseMigrationsEndPoint();
            }
            else
            {
                app.UseExceptionHandler("/Home/Error");
                app.UseHsts();
            }

            app.UseHttpsRedirection();
            app.UseRouting();

            app.UseAuthentication();
            app.UseAuthorization();

            app.MapStaticAssets();

            app.MapControllerRoute(
                name: "default",
                pattern: "{controller=Home}/{action=Index}/{id?}")
                .WithStaticAssets();

            app.MapRazorPages()
               .WithStaticAssets();

            app.Run();
        }

        private static async Task SeedAdminAsync(IServiceProvider services)
        {
            using var scope = services.CreateScope();

            var dbContext = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();

            var userManager = scope.ServiceProvider
                .GetRequiredService<UserManager<ApplicationUser>>();

            var roleManager = scope.ServiceProvider
                .GetRequiredService<RoleManager<IdentityRole>>();

            // Apply existing migrations
            await dbContext.Database.MigrateAsync();

            if (!await roleManager.RoleExistsAsync("Admin"))
            {
                var result = await roleManager.CreateAsync(new IdentityRole("Admin"));
                if (!result.Succeeded)
                {
                    throw new InvalidOperationException(
                        "Unable to create Admin role: " +
                        string.Join("; ", result.Errors.Select(error => error.Description)));
                }
            }

            var admin = await EnsureUserAsync(userManager, "admin@admin.com", "Admin");
            await EnsureRoleAsync(userManager, admin, "Admin");
        }

        private static async Task<ApplicationUser> EnsureUserAsync(
            UserManager<ApplicationUser> userManager,
            string email,
            string userType)
        {
            const string password = "Abc_123";
            var user = await userManager.FindByEmailAsync(email);

            if (user is null)
            {
                user = new ApplicationUser
                {
                    UserName = email,
                    Email = email,
                    EmailConfirmed = true,
                    UserType = userType,
                };

                var createResult = await userManager.CreateAsync(user, password);
                EnsureSucceeded(createResult, $"Unable to create {email}");
            }
            else
            {
                user.UserName = email;
                user.Email = email;
                user.EmailConfirmed = true;
                user.UserType = userType;
                EnsureSucceeded(await userManager.UpdateAsync(user), $"Unable to update {email}");

                var resetToken = await userManager.GeneratePasswordResetTokenAsync(user);
                EnsureSucceeded(
                    await userManager.ResetPasswordAsync(user, resetToken, password),
                    $"Unable to reset password for {email}");
            }

            return user;
        }

        private static async Task EnsureRoleAsync(
            UserManager<ApplicationUser> userManager,
            ApplicationUser user,
            string role)
        {
            if (!await userManager.IsInRoleAsync(user, role))
            {
                EnsureSucceeded(
                    await userManager.AddToRoleAsync(user, role),
                    $"Unable to assign {role} role to {user.Email}");
            }
        }

        private static void EnsureSucceeded(IdentityResult result, string message)
        {
            if (!result.Succeeded)
            {
                throw new InvalidOperationException(
                    $"{message}: " +
                    string.Join("; ", result.Errors.Select(error => error.Description)));
            }
        }
    }
}
