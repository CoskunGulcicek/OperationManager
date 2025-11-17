using System.ComponentModel.DataAnnotations;

namespace OpsManager.Users.Dto;

public class ChangeUserLanguageDto
{
    [Required]
    public string LanguageName { get; set; }
}