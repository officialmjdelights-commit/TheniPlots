using System.Text.Json;
using PlotLayout3D.Models;

namespace PlotLayout3D.Repositories;

public interface ILayoutRepository
{
    LayoutMap GetLayout();
    PlotInfo GetPlot(int plotNo);
}

public class LayoutRepository : ILayoutRepository
{
    private readonly LayoutMap _layout;

    public LayoutRepository(IWebHostEnvironment env)
    {
        var path = Path.Combine(env.ContentRootPath, "Data", "layout.json");
        var opts = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        _layout = JsonSerializer.Deserialize<LayoutMap>(File.ReadAllText(path), opts)
                  ?? throw new InvalidOperationException("layout.json is invalid");
    }

    public LayoutMap GetLayout() => _layout;
    public PlotInfo GetPlot(int plotNo) => _layout.Plots.FirstOrDefault(p => p.PlotNo == plotNo);
}
