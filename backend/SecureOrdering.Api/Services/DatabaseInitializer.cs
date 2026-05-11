using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;

namespace SecureOrdering.Api.Services;

public static class DatabaseInitializer
{
    public static async Task EnsureApplicationSchemaAsync(ApplicationDbContext dbContext)
    {
    
        var migrations = dbContext.Database.GetMigrations();

        if (migrations.Any())
        {
            await dbContext.Database.MigrateAsync();
            return;
        }
        
        await dbContext.Database.EnsureCreatedAsync();
    }
}
