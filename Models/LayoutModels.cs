namespace PlotLayout3D.Models;

public class LayoutMap
{
    public string Title { get; set; } = "";
    public List<PlotInfo> Plots { get; set; } = new();
    public List<Zone> Roads { get; set; } = new();
    public List<Zone> ExistingRoads { get; set; } = new();
    public List<Zone> Parks { get; set; } = new();
    public List<Zone> Utilities { get; set; } = new();
    public double[][] Boundary { get; set; } = Array.Empty<double[]>();
    public List<PattaArea> Patta { get; set; } = new();
    public Engineer Engineer { get; set; } = new();
    public double PattaTotal => Patta.Sum(p => p.AreaSqM);
}

public class Zone
{
    public string Name { get; set; } = "";
    public double[][] Points { get; set; } = Array.Empty<double[]>();
}

public class PlotInfo
{
    public int PlotNo { get; set; }
    public double AreaSqFt { get; set; }
    public double AreaCent { get; set; }
    public string Status { get; set; } = "Available";
    public string Facing { get; set; } = "";
    public double[][] Points { get; set; } = Array.Empty<double[]>();

    // Derived values (also returned by the API)
    public double AreaSqM => Math.Round(AreaSqFt * 0.09290304, 2);
    public double AreaSqYd => Math.Round(AreaSqFt / 9.0, 2);
}

public class PattaArea { public string SfNo { get; set; } = ""; public double AreaSqM { get; set; } }
public class Engineer { public string Role { get; set; } = ""; public string Firm { get; set; } = ""; public string Name { get; set; } = ""; }
