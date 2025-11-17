using OpsManager.Debugging;

namespace OpsManager;

public class OpsManagerConsts
{
    public const string LocalizationSourceName = "OpsManager";

    public const string ConnectionStringName = "Default";

    public const bool MultiTenancyEnabled = true;


    /// <summary>
    /// Default pass phrase for SimpleStringCipher decrypt/encrypt operations
    /// </summary>
    public static readonly string DefaultPassPhrase =
        DebugHelper.IsDebug ? "gsKxGZ012HLL3MI5" : "4be8156a1dc54ed3b65c16c750549fea";
}
