using OpsManager.Configuration.Dto;
using System.Threading.Tasks;

namespace OpsManager.Configuration;

public interface IConfigurationAppService
{
    Task ChangeUiTheme(ChangeUiThemeInput input);
}
