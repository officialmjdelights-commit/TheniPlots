namespace PlotLayout3D.Entities
{
    public class Plot
    {
        public int Id { get; set; }
        public string PlotNumber { get; set; }
        public string ProjectName { get; set; }
        public string Location { get; set; }
        public decimal AreaSqFt { get; set; }
        public decimal Price { get; set; }
        public string Facing { get; set; }
        public string Status { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public string Description { get; set; }
        public string BoundaryJson { get; set; }
        public DateTime CreatedAt { get; set; }

    }
}
