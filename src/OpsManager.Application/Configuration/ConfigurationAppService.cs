using Abp.Authorization;
using Abp.Runtime.Session;
using OpsManager.Configuration.Dto;
using System.Threading.Tasks;

namespace OpsManager.Configuration;

[AbpAuthorize]
public class ConfigurationAppService : OpsManagerAppServiceBase, IConfigurationAppService
{
    public async Task ChangeUiTheme(ChangeUiThemeInput input)
    {
        await SettingManager.ChangeSettingForUserAsync(AbpSession.ToUserIdentifier(), AppSettingNames.UiTheme, input.Theme);
    }
}
