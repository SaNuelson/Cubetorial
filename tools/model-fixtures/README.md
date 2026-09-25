# Unity model fixtures

This optional .NET 9 tool compiles the original model source directly and exports its move tables and 30 intermediate
states per family. The app and normal tests do not require .NET or the Unity checkout.

```powershell
dotnet run --project tools/model-fixtures -p:UnityModelRoot=C:/Users/sanue/Repositories/Unity/Cubetorial/Packages/dev.sanuel.cubetorial.model -- src/domain/model/unity-fixtures.json
```

Adjust the source path for your machine. `UnusedUnityImport.cs` satisfies an unused Plastic SCM namespace import in the
Unity source; it does not replace any puzzle behavior.

The JSON fixture is generated output checked into this repository. Regenerate deliberately when the C# reference
changes, then review the parity tests rather than updating expected results to hide a regression.
