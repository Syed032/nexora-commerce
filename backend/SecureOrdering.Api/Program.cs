using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.Extensions.FileProviders;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Middleware;
using SecureOrdering.Api.Security;
using SecureOrdering.Api.Services;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddHttpClient();
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IPasswordService, PasswordService>();
builder.Services.AddScoped<DemoProductImportService>();
builder.Services.AddScoped<ISeeder, DataSeeder>();

var jwtKey = builder.Configuration["Jwt:Key"]
             ?? throw new InvalidOperationException("JWT signing key is not configured.");
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateIssuerSigningKey = true,
            ValidateLifetime = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = signingKey,
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization(options =>
{
    foreach (var permission in AppPermissions.All)
    {
        options.AddPolicy(permission, policy =>
        {
            policy.RequireAuthenticatedUser();
            policy.RequireClaim(PermissionClaimTypes.Permission, permission);
        });
    }
});
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Secure Ordering API",
        Version = "v1",
        Description = "Secure Product Ordering & Inventory Management API."
    });

    var bearerScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter JWT bearer token only.",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    };
    var bearerSchemeReference = new OpenApiSecuritySchemeReference("Bearer", null, null);

    options.AddSecurityDefinition("Bearer", bearerScheme);
    options.AddSecurityRequirement(_ => new OpenApiSecurityRequirement
    {
        { bearerSchemeReference, new List<string>() }
    });
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("frontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173",
                "https://localhost:5173",
                "http://localhost:5174",
                "https://localhost:5174")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

app.Use(async (context, next) =>
{
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";

    await next();
});


var webRootPath = app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
Directory.CreateDirectory(webRootPath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(webRootPath),
    RequestPath = ""
});

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseCors("frontend");
app.UseAuthentication();
app.UseAuthorization();

app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "Secure Ordering API v1");
    options.RoutePrefix = "swagger";
    options.DocumentTitle = "Secure Ordering API Docs";
});

app.MapGet("/", () => Results.Redirect("/swagger"))
    .ExcludeFromDescription();
app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var db = services.GetRequiredService<ApplicationDbContext>();
    await DatabaseInitializer.EnsureApplicationSchemaAsync(db);

    var seeder = services.GetRequiredService<ISeeder>();
    await seeder.SeedAsync();
}

app.Run();







// using Microsoft.AspNetCore.Authentication.JwtBearer;
// using Microsoft.EntityFrameworkCore;
// using Microsoft.IdentityModel.Tokens;
// using Microsoft.OpenApi;
// using Microsoft.Extensions.FileProviders;
// using SecureOrdering.Api.Data;
// using SecureOrdering.Api.Middleware;
// using SecureOrdering.Api.Security;
// using SecureOrdering.Api.Services;
// using System.Text;

// // Creates the application builder.
// // Used to configure services, authentication, database, Swagger, etc.
// var builder = WebApplication.CreateBuilder(args);

// // Adds support for API controllers.
// builder.Services.AddControllers();

// // Required for Swagger/OpenAPI endpoint discovery.
// builder.Services.AddEndpointsApiExplorer();

// // Registers HttpClient service.
// // Used for external API calls like DummyJSON.
// builder.Services.AddHttpClient();

// // Registers Entity Framework DbContext with PostgreSQL connection.
// builder.Services.AddDbContext<ApplicationDbContext>(options =>
//     options.UseNpgsql(
//         builder.Configuration.GetConnectionString("DefaultConnection")));

// // Registers TokenService for JWT token generation.
// builder.Services.AddScoped<ITokenService, TokenService>();

// // Registers PasswordService for password hashing and verification.
// builder.Services.AddScoped<IPasswordService, PasswordService>();

// // Registers DummyJSON product import service.
// builder.Services.AddScoped<DemoProductImportService>();

// // Registers Seeder service for inserting initial demo/admin data.
// builder.Services.AddScoped<ISeeder, DataSeeder>();

// // Reads JWT secret key from appsettings.json.
// // Throws error if key is missing.
// var jwtKey = builder.Configuration["Jwt:Key"]
//              ?? throw new InvalidOperationException(
//                  "JWT signing key is not configured.");

// // Converts JWT secret string into security key object.
// // Used for signing and validating JWT tokens.
// var signingKey = new SymmetricSecurityKey(
//     Encoding.UTF8.GetBytes(jwtKey));

// // Configures JWT authentication.
// builder.Services
//     .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)

//     // Configures JWT bearer token validation rules.
//     .AddJwtBearer(options =>
//     {
//         options.TokenValidationParameters =
//             new TokenValidationParameters
//             {
//                 // Validates token issuer.
//                 ValidateIssuer = true,

//                 // Validates token audience.
//                 ValidateAudience = true,

//                 // Validates token signature.
//                 ValidateIssuerSigningKey = true,

//                 // Validates token expiration time.
//                 ValidateLifetime = true,

//                 // Expected token issuer from appsettings.json.
//                 ValidIssuer = builder.Configuration["Jwt:Issuer"],

//                 // Expected token audience from appsettings.json.
//                 ValidAudience = builder.Configuration["Jwt:Audience"],

//                 // Secret key used to validate JWT signature.
//                 IssuerSigningKey = signingKey,

//                 // No extra expiration time tolerance.
//                 ClockSkew = TimeSpan.Zero
//             };
//     });

// // Configures permission-based authorization policies.
// builder.Services.AddAuthorization(options =>
// {
//     // Creates one policy for every permission.
//     foreach (var permission in AppPermissions.All)
//     {
//         options.AddPolicy(permission, policy =>
//         {
//             // User must be logged in.
//             policy.RequireAuthenticatedUser();

//             // JWT token must contain required permission claim.
//             policy.RequireClaim(
//                 PermissionClaimTypes.Permission,
//                 permission);
//         });
//     }
// });

// // Configures Swagger/OpenAPI documentation.
// builder.Services.AddSwaggerGen(options =>
// {
//     // Basic Swagger API information.
//     options.SwaggerDoc("v1", new OpenApiInfo
//     {
//         Title = "Secure Ordering API",
//         Version = "v1",
//         Description = "Secure Product Ordering & Inventory Management API."
//     });

//     // Configures JWT Bearer authentication in Swagger.
//     var bearerScheme = new OpenApiSecurityScheme
//     {
//         Name = "Authorization",
//         Description = "Enter JWT bearer token only.",
//         In = ParameterLocation.Header,
//         Type = SecuritySchemeType.Http,
//         Scheme = "bearer",
//         BearerFormat = "JWT"
//     };

//     // Reference to Bearer auth scheme.
//     var bearerSchemeReference =
//         new OpenApiSecuritySchemeReference(
//             "Bearer",
//             null,
//             null);

//     // Adds Bearer authentication support to Swagger.
//     options.AddSecurityDefinition("Bearer", bearerScheme);

//     // Applies Bearer authentication globally in Swagger.
//     options.AddSecurityRequirement(_ =>
//         new OpenApiSecurityRequirement
//         {
//             { bearerSchemeReference, new List<string>() }
//         });
// });

// // Configures CORS policy for frontend access.
// builder.Services.AddCors(options =>
// {
//     options.AddPolicy("frontend", policy =>
//     {
//         // Allows React frontend URLs.
//         policy.WithOrigins(
//                 "http://localhost:5173",
//                 "https://localhost:5173")

//             // Allows all request headers.
//             .AllowAnyHeader()

//             // Allows all HTTP methods (GET, POST, PUT, DELETE).
//             .AllowAnyMethod()

//             // Allows credentials/cookies if needed.
//             .AllowCredentials();
//     });
// });

// // Builds the configured application.
// var app = builder.Build();

// // Global exception handling middleware.
// // Catches unhandled errors and returns clean responses.
// app.UseMiddleware<ExceptionHandlingMiddleware>();

// // Adds basic security headers to responses.
// app.Use(async (context, next) =>
// {
//     // Prevents clickjacking attacks.
//     context.Response.Headers["X-Frame-Options"] = "DENY";

//     // Prevents browser MIME-type sniffing.
//     context.Response.Headers["X-Content-Type-Options"] = "nosniff";

//     // Continue to next middleware.
//     await next();
// });

// // Gets or creates wwwroot path for static files.
// var webRootPath =
//     app.Environment.WebRootPath
//     ?? Path.Combine(
//         app.Environment.ContentRootPath,
//         "wwwroot");

// // Creates wwwroot folder if missing.
// Directory.CreateDirectory(webRootPath);

// // Enables serving static files from wwwroot folder.
// app.UseStaticFiles(new StaticFileOptions
// {
//     FileProvider = new PhysicalFileProvider(webRootPath),
//     RequestPath = ""
// });

// // Production-only security configuration.
// if (!app.Environment.IsDevelopment())
// {
//     // Tells browsers to always use HTTPS.
//     app.UseHsts();

//     // Redirects HTTP requests to HTTPS.
//     app.UseHttpsRedirection();
// }

// // Applies frontend CORS policy.
// app.UseCors("frontend");

// // Enables JWT authentication middleware.
// app.UseAuthentication();

// // Enables authorization middleware.
// app.UseAuthorization();

// // Enables Swagger JSON generation.
// app.UseSwagger();

// // Enables Swagger UI webpage.
// app.UseSwaggerUI(options =>
// {
//     // Swagger JSON endpoint.
//     options.SwaggerEndpoint(
//         "/swagger/v1/swagger.json",
//         "Secure Ordering API v1");

//     // Swagger UI route.
//     options.RoutePrefix = "swagger";

//     // Browser tab title.
//     options.DocumentTitle = "Secure Ordering API Docs";
// });

// // Redirects root URL "/" to Swagger UI.
// app.MapGet("/", () => Results.Redirect("/swagger"))

//     // Hides redirect endpoint from Swagger docs.
//     .ExcludeFromDescription();

// // Enables controller routes/endpoints.
// app.MapControllers();

// // Creates temporary startup service scope.
// using (var scope = app.Services.CreateScope())
// {
//     // Gets service provider from scope.
//     var services = scope.ServiceProvider;

//     // Gets database context service.
//     var db =
//         services.GetRequiredService<ApplicationDbContext>();

//     // Ensures database and tables exist.
//     await DatabaseInitializer
//         .EnsureApplicationSchemaAsync(db);

//     // Gets Seeder service.
//     var seeder =
//         services.GetRequiredService<ISeeder>();

//     // Inserts default/demo/admin data.
//     await seeder.SeedAsync();
// }

// // Starts the web server and begins listening for requests.
// app.Run();
