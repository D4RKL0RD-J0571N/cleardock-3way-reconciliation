using Acr.Core.Models;
using Acr.Core.Services;

namespace Acr.Tests.Core;

public sealed class OperationalSafetyPolicyTests
{
    [Theory]
    [InlineData(OperationalSafetyMode.Development, OperationalActionKind.WriteAutomatedOrBackground)]
    [InlineData(OperationalSafetyMode.Development, OperationalActionKind.WriteExplicitUserSaveOrSync)]
    [InlineData(OperationalSafetyMode.Development, OperationalActionKind.WriteToNewExportPath)]
    [InlineData(OperationalSafetyMode.Testing, OperationalActionKind.WriteAutomatedOrBackground)]
    [InlineData(OperationalSafetyMode.Testing, OperationalActionKind.WriteExplicitUserSaveOrSync)]
    [InlineData(OperationalSafetyMode.Testing, OperationalActionKind.WriteToNewExportPath)]
    [InlineData(OperationalSafetyMode.Production, OperationalActionKind.WriteAutomatedOrBackground)]
    [InlineData(OperationalSafetyMode.Production, OperationalActionKind.WriteExplicitUserSaveOrSync)]
    [InlineData(OperationalSafetyMode.Production, OperationalActionKind.WriteToNewExportPath)]
    public void ProductionSourceWorkbook_IsAlwaysReadOnly_AcrossAllModes(
        OperationalSafetyMode mode,
        OperationalActionKind action)
    {
        Assert.False(OperationalSafetyPolicy.CanWriteProductionSource(mode));

        SafetyPolicyDecision decision = OperationalSafetyPolicy.EvaluateAccess(
            mode, OperationalTargetKind.ProductionSourceWorkbook, action);

        Assert.False(decision.IsAllowed);
        Assert.Equal("PRODUCTION_SOURCE_READ_ONLY", decision.ReasonCode);
        Assert.Equal(mode == OperationalSafetyMode.Testing, decision.MustRedirectToTemp);
    }

    [Fact]
    public void OperationalDailyLog_WritableOnlyInProductionWithExplicitUserAction()
    {
        Assert.False(OperationalSafetyPolicy.CanWriteOperationalDailyLog(OperationalSafetyMode.Development, true));
        Assert.False(OperationalSafetyPolicy.CanWriteOperationalDailyLog(OperationalSafetyMode.Testing, true));
        Assert.False(OperationalSafetyPolicy.CanWriteOperationalDailyLog(OperationalSafetyMode.Production, false));
        Assert.True(OperationalSafetyPolicy.CanWriteOperationalDailyLog(OperationalSafetyMode.Production, true));

        SafetyPolicyDecision devDecision = OperationalSafetyPolicy.EvaluateAccess(
            OperationalSafetyMode.Development, OperationalTargetKind.OperationalDailyLog, OperationalActionKind.WriteExplicitUserSaveOrSync);
        Assert.False(devDecision.IsAllowed);
        Assert.Equal("DEV_DAILY_LOG_READ_ONLY", devDecision.ReasonCode);

        SafetyPolicyDecision testDecision = OperationalSafetyPolicy.EvaluateAccess(
            OperationalSafetyMode.Testing, OperationalTargetKind.OperationalDailyLog, OperationalActionKind.WriteExplicitUserSaveOrSync);
        Assert.False(testDecision.IsAllowed);
        Assert.True(testDecision.MustRedirectToTemp);
        Assert.Equal("TESTING_REDIRECT_TO_TEMP", testDecision.ReasonCode);

        SafetyPolicyDecision prodBgDecision = OperationalSafetyPolicy.EvaluateAccess(
            OperationalSafetyMode.Production, OperationalTargetKind.OperationalDailyLog, OperationalActionKind.WriteAutomatedOrBackground);
        Assert.False(prodBgDecision.IsAllowed);
        Assert.Equal("PROD_REQUIRES_EXPLICIT_USER_ACTION", prodBgDecision.ReasonCode);

        SafetyPolicyDecision prodExplicitDecision = OperationalSafetyPolicy.EvaluateAccess(
            OperationalSafetyMode.Production, OperationalTargetKind.OperationalDailyLog, OperationalActionKind.WriteExplicitUserSaveOrSync);
        Assert.True(prodExplicitDecision.IsAllowed);
        Assert.False(prodExplicitDecision.MustRedirectToTemp);
        Assert.Equal("PROD_EXPLICIT_SAVE_ALLOWED", prodExplicitDecision.ReasonCode);
    }

    [Fact]
    public void TestingMode_RedirectsClosureExportsAndReportsToTemp()
    {
        Assert.True(OperationalSafetyPolicy.MustRedirectWritesToTemp(OperationalSafetyMode.Testing));
        Assert.False(OperationalSafetyPolicy.MustRedirectWritesToTemp(OperationalSafetyMode.Development));
        Assert.False(OperationalSafetyPolicy.MustRedirectWritesToTemp(OperationalSafetyMode.Production));

        SafetyPolicyDecision exportDecision = OperationalSafetyPolicy.EvaluateAccess(
            OperationalSafetyMode.Testing, OperationalTargetKind.ClosureExportOutput, OperationalActionKind.WriteToNewExportPath);
        Assert.True(exportDecision.IsAllowed);
        Assert.True(exportDecision.MustRedirectToTemp);
        Assert.Equal("TESTING_EXPORT_ISOLATED_TEMP", exportDecision.ReasonCode);

        SafetyPolicyDecision reportDecision = OperationalSafetyPolicy.EvaluateAccess(
            OperationalSafetyMode.Testing, OperationalTargetKind.LocalReportArtifact, OperationalActionKind.WriteAutomatedOrBackground);
        Assert.True(reportDecision.IsAllowed);
        Assert.True(reportDecision.MustRedirectToTemp);
    }

    [Fact]
    public void NormalizeComparablePath_And_IsUnderProtectedRoot_HandleSlashesCaseAndTrailingSeparators()
    {
        string normalized = OperationalSafetyPolicy.NormalizeComparablePath("  C:/Workspaces/ClearDock/data/IMP-101/  ");
        Assert.Equal(@"C:\WORKSPACES\CLEARDOCK\DATA\IMP-101", normalized);

        Assert.True(OperationalSafetyPolicy.IsUnderProtectedRoot(
            "C:/Workspaces/ClearDock/data/IMP-101/IMP-101.xlsm",
            @"C:\Workspaces\ClearDock\data\"));

        Assert.False(OperationalSafetyPolicy.IsUnderProtectedRoot(
            @"C:\Workspaces\ClearDock\data_backup\IMP-101.xlsm",
            @"C:\Workspaces\ClearDock\data"));

        Assert.True(OperationalSafetyPolicy.IsSameProtectedFile(
            "C:/Workspaces/ClearDock/Daily_Operations_Log.xlsx",
            @"c:\workspaces\cleardock\Daily_Operations_Log.xlsx"));
    }

    [Fact]
    public void NormalizeComparablePath_CollapsesDotAndDotDotSegments_AndBlocksTraversalBypass()
    {
        Assert.True(OperationalSafetyPolicy.IsUnderProtectedRoot(
            @"C:\Workspaces\outside\..\data\IMP-101.xlsm",
            @"C:\Workspaces\data"));

        Assert.False(OperationalSafetyPolicy.IsUnderProtectedRoot(
            @"C:\Workspaces\data\..\outside\file.xlsm",
            @"C:\Workspaces\data"));

        Assert.True(OperationalSafetyPolicy.IsSameProtectedFile(
            @"C:\Workspaces\sub\..\Daily_Operations_Log.xlsx",
            @"C:\Workspaces\Daily_Operations_Log.xlsx"));

        Assert.True(OperationalSafetyPolicy.IsSameProtectedFile(
            @"C:\Workspaces\.\Daily_Operations_Log.xlsx",
            @"C:\Workspaces\Daily_Operations_Log.xlsx"));

        Assert.Equal(@"C:\DATA\IMP-101.XLSM", OperationalSafetyPolicy.NormalizeComparablePath(@"C:\..\..\data\IMP-101.xlsm"));
        Assert.Equal(@"\\SERVER\SHARE\DATA\IMP-101.XLSM", OperationalSafetyPolicy.NormalizeComparablePath(@"\\server\share\..\..\outside\..\data\IMP-101.xlsm"));
        Assert.True(OperationalSafetyPolicy.IsUnderProtectedRoot(@"C:\data\IMP-101.xlsm", @"C:\"));
    }
}
