using System.ComponentModel.DataAnnotations;

namespace OpsManager.Configuration.Dto;

public class ChangeUiThemeInput
{
    [Required]
    [StringLength(32)]
    public string Theme { get; set; }
}
