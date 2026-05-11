namespace SecureOrdering.Api.Dtos.Admin;

public class DemoImportResponse
{
    public string Message { get; set; } = string.Empty;
    public int ImportedCount { get; set; }
    public int SkippedCount { get; set; }
}
