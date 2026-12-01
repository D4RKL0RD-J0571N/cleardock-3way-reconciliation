using Acr.Core.Models;
using Acr.Core.Services;
using Acr.Infrastructure.Excel;
using Acr.Infrastructure.Safety;
using Acr.Infrastructure.Sync;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;

namespace Acr.Tests.Infrastructure;

public sealed class HistoricalSyncIdempotencyTests : IDisposable
{
    private static readonly string ProductionDataDir =
        Environment.GetEnvironmentVariable("CLEARDOCK_CORPUS_DIR") ?? Path.Combine(Path.GetTempPath(), "ClearDock_DisabledCorpus");
    private static readonly string ProductionDailyLogPath =
        Environment.GetEnvironmentVariable("CLEARDOCK_DAILY_LOG_PATH") ?? Path.Combine(Path.GetTempPath(), "ClearDock_Daily_Operations_Log.xlsx");

    private readonly string _tempRoot;
    private readonly OperationalSafetyGuard _testingGuard;

    public HistoricalSyncIdempotencyTests()
    {
        _tempRoot = Path.Combine(Path.GetTempPath(), $"AcrSyncTests_{Guid.NewGuid():N}");
        Directory.CreateDirectory(_tempRoot);
        _testingGuard = new OperationalSafetyGuard(
            OperationalSafetyMode.Testing,
            ProductionDataDir,
            ProductionDailyLogPath,
            _tempRoot);
    }

    public void Dispose()
    {
        try
        {
            if (Directory.Exists(_tempRoot))
                Directory.Delete(_tempRoot, recursive: true);
        }
        catch (IOException)
        {
        }
        catch (UnauthorizedAccessException)
        {
        }
    }

    [Fact]
    public void SharedStringsDecoyTrap_DoesNotMatchAuthorFromSharedStrings()
    {
        CreateSyntheticEdgeClosureWorkbook("shared_decoy.xlsx", "IMP-904", "4100009004", "10", "45000", false);
        string copy = Path.Combine(_tempRoot, "no_match.xlsx");
        using (SpreadsheetDocument doc = SpreadsheetDocument.Create(copy, SpreadsheetDocumentType.Workbook))
        {
            WorkbookPart wbPart = doc.AddWorkbookPart();
            wbPart.Workbook = new Workbook();
            Sheets sheets = wbPart.Workbook.AppendChild(new Sheets());
            SheetData dg = AddWorksheet(wbPart, sheets, "DATOS GENERALES", 1);
            dg.AppendChild(CreateRow(7, ("C7", "IMP-905", CellValues.String)));
            dg.AppendChild(CreateRow(33, ("B33", "Other Analyst", CellValues.String)));
            var sst = wbPart.AddNewPart<SharedStringTablePart>();
            sst.SharedStringTable = new SharedStringTable(new SharedStringItem(new Text(HistoricalIdentityMatcher.CanonicalTargetAuthor)));
            wbPart.Workbook.Save();
        }

        HistoricalSyncPreview preview = HistoricalClosureScanner.Scan(_tempRoot, Array.Empty<DailyLogEntry>(), _testingGuard);

        Assert.Equal(2, preview.TotalWorkbooksScanned);
        Assert.Equal(1, preview.TargetAuthorWorkbooksMatched);
    }

    [Fact]
    public void SyntheticXmlEdgeCases_InlineStringAnd1904DateAndMissingPedido41()
    {
        CreateSynthetic1904ClosureWorkbook("synthetic_1904.xlsx");
        DailyLogEntry[] existingLog =
        [
            new DailyLogEntry
            {
                ContainerId = "IMP-901",
                NormalizedContainerId = "IMP-901",
                Pedido41 = "4100009001"
            }
        ];

        HistoricalSyncPreview preview = HistoricalClosureScanner.Scan(_tempRoot, existingLog, _testingGuard);

        HistoricalSyncRecord record = Assert.Single(preview.RawRecords);
        Assert.Equal("IMP-901", record.Identity.NormalizedContainerId);
        Assert.Null(record.Identity.Pedido41);
        Assert.Equal(new DateOnly(1904, 1, 2), record.Identity.RevisionDate);

        HistoricalMatchResult match = Assert.Single(preview.MatchResults);
        Assert.Equal(HistoricalMatchKind.MatchedByContainerFallbackRequiresReview, match.MatchKind);
        Assert.True(match.RequiresHumanReview);
        Assert.Contains(HumanReviewReason.MissingPedido41, match.MatchReviewReasons);
    }

    [Fact]
    public void Scan_MalformedOaDateMinus657435AndInt32Overflow_DoesNotAbortScan()
    {
        CreateSyntheticEdgeClosureWorkbook(
            "bad_oa_and_overflow.xlsx",
            "IMP-902",
            c9Value: "9223372036854775808",
            c13Value: "9999999999999",
            c30Value: "-657435",
            omitCierreRowAttributes: false);
        CreateSynthetic1904ClosureWorkbook("valid_neighbor.xlsx");

        HistoricalSyncPreview preview = HistoricalClosureScanner.Scan(_tempRoot, Array.Empty<DailyLogEntry>(), _testingGuard);

        Assert.Empty(preview.SkippedOrErrorFiles);
        Assert.Equal(2, preview.TargetAuthorWorkbooksMatched);
        HistoricalSyncRecord edgeRecord = preview.RawRecords.Single(r => r.Identity.NormalizedContainerId == "IMP-902");
        Assert.Null(edgeRecord.Identity.RevisionDate);
        Assert.Null(edgeRecord.TheoreticalCartons);
        Assert.Equal("9223372036854775808", edgeRecord.Identity.Pedido41);
        Assert.Contains(preview.RawRecords, r => r.Identity.NormalizedContainerId == "IMP-901");
    }

    [Fact]
    public void Scan_CierreRecepRowsWithoutRowAttribute_UsesSequentialFallbackRowIndex()
    {
        CreateSyntheticEdgeClosureWorkbook(
            "no_row_attr.xlsx",
            "IMP-903",
            c9Value: "4100009003",
            c13Value: "10",
            c30Value: "45000",
            omitCierreRowAttributes: true);

        HistoricalSyncPreview preview = HistoricalClosureScanner.Scan(_tempRoot, Array.Empty<DailyLogEntry>(), _testingGuard);

        Assert.Empty(preview.SkippedOrErrorFiles);
        HistoricalSyncRecord record = Assert.Single(preview.RawRecords);
        Assert.Equal("IMP-903", record.Identity.NormalizedContainerId);
        Assert.Equal(1, record.ActualCierreRecepItemsCount);
        Assert.Equal(1, record.CierreRecepDistinctPoCount);
    }

    private string CopyFixtureToTemp(string relativePath)
    {
        string source = Path.Combine(ProductionDataDir, relativePath);
        string dest = Path.Combine(_tempRoot, relativePath);
        Directory.CreateDirectory(Path.GetDirectoryName(dest)!);
        File.Copy(source, dest, overwrite: true);
        return dest;
    }

    private static void AssertReviewReason(HistoricalSyncPreview preview, string containerId, HumanReviewReason expected)
    {
        CollapsedHistoricalCandidate candidate = preview.CollapsedCandidates
            .Single(c => c.PrimaryRecord.Identity.NormalizedContainerId == containerId);
        Assert.Contains(expected, candidate.CombinedReviewReasons);
    }

    private void CreateSynthetic1904ClosureWorkbook(string filename)
    {
        string path = Path.Combine(_tempRoot, filename);
        using SpreadsheetDocument doc = SpreadsheetDocument.Create(path, SpreadsheetDocumentType.Workbook);
        WorkbookPart wbPart = doc.AddWorkbookPart();
        wbPart.Workbook = new Workbook(new WorkbookProperties { Date1904 = true });
        Sheets sheets = wbPart.Workbook.AppendChild(new Sheets());

        SheetData dgData = AddWorksheet(wbPart, sheets, "DATOS GENERALES", 1);
        PopulateSyntheticDgSheet(dgData);

        SheetData crData = AddWorksheet(wbPart, sheets, "CIERRE RECEP", 2);
        crData.AppendChild(CreateRow(13, ("A13", "4300009001", CellValues.String), ("E13", "1002003001", CellValues.String)));
        wbPart.Workbook.Save();
    }

    private void CreateSyntheticEdgeClosureWorkbook(
        string filename,
        string containerId,
        string c9Value,
        string c13Value,
        string c30Value,
        bool omitCierreRowAttributes)
    {
        string path = Path.Combine(_tempRoot, filename);
        using SpreadsheetDocument doc = SpreadsheetDocument.Create(path, SpreadsheetDocumentType.Workbook);
        WorkbookPart wbPart = doc.AddWorkbookPart();
        wbPart.Workbook = new Workbook();
        Sheets sheets = wbPart.Workbook.AppendChild(new Sheets());

        SheetData dgData = AddWorksheet(wbPart, sheets, "DATOS GENERALES", 1);
        PopulateSyntheticDgSheet(dgData);
        dgData.Elements<Row>().First(r => r.RowIndex?.Value == 7).Elements<Cell>().First().CellValue = new CellValue(containerId);
        dgData.Elements<Row>().First(r => r.RowIndex?.Value == 13).Elements<Cell>().First().CellValue = new CellValue(c13Value);
        dgData.Elements<Row>().First(r => r.RowIndex?.Value == 30).Elements<Cell>().First().CellValue = new CellValue(c30Value);
        dgData.AppendChild(CreateRow(9, ("C9", c9Value, CellValues.Number)));

        SheetData crData = AddWorksheet(wbPart, sheets, "CIERRE RECEP", 2);
        PopulateEdgeCierreSheet(crData, omitCierreRowAttributes);
        wbPart.Workbook.Save();
    }

    private static void PopulateEdgeCierreSheet(SheetData crData, bool omitRowAttributes)
    {
        if (!omitRowAttributes)
        {
            crData.AppendChild(CreateRow(13, ("A13", "4300009002", CellValues.String), ("E13", "1002003002", CellValues.String)));
            return;
        }

        for (int i = 1; i <= 12; i++)
            crData.AppendChild(new Row());

        var dataRow = new Row();
        dataRow.AppendChild(new Cell { CellReference = "A13", DataType = CellValues.String, CellValue = new CellValue("4300009002") });
        dataRow.AppendChild(new Cell { CellReference = "E13", DataType = CellValues.String, CellValue = new CellValue("1002003002") });
        crData.AppendChild(dataRow);
    }

    private static void PopulateSyntheticDgSheet(SheetData dgData)
    {
        dgData.AppendChild(CreateRow(7, ("C7", "IMP-901", CellValues.String)));
        dgData.AppendChild(CreateRow(8, ("C8", "4300009001", CellValues.String)));
        dgData.AppendChild(CreateRow(10, ("C10", "SYNTHETIC VENDOR", CellValues.String)));
        dgData.AppendChild(CreateRow(13, ("C13", "10", CellValues.Number)));
        dgData.AppendChild(CreateRow(14, ("C14", "10", CellValues.Number)));
        dgData.AppendChild(CreateRow(18, ("C18", "1", CellValues.Number)));
        dgData.AppendChild(CreateRow(30, ("C30", "1", CellValues.Number)));

        var b33Row = new Row { RowIndex = 33 };
        b33Row.AppendChild(new Cell
        {
            CellReference = "B33",
            DataType = CellValues.InlineString,
            InlineString = new InlineString(new Text("ELABORADO POR:\nAlex Mercer"))
        });
        dgData.AppendChild(b33Row);
    }

    private static SheetData AddWorksheet(WorkbookPart wbPart, Sheets sheets, string name, uint sheetId)
    {
        WorksheetPart wsPart = wbPart.AddNewPart<WorksheetPart>();
        var data = new SheetData();
        wsPart.Worksheet = new Worksheet(data);
        sheets.AppendChild(new Sheet { Id = wbPart.GetIdOfPart(wsPart), SheetId = sheetId, Name = name });
        return data;
    }

    private static Row CreateRow(uint rowIndex, params (string Ref, string Value, CellValues Type)[] cells)
    {
        var row = new Row { RowIndex = rowIndex };
        foreach ((string cellRef, string value, CellValues type) in cells)
            row.AppendChild(new Cell { CellReference = cellRef, DataType = type, CellValue = new CellValue(value) });
        return row;
    }
}
