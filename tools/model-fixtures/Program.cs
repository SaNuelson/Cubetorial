using System.Text.Json;
using Cubetorial.Model.Base;
using Cubetorial.Model.Rubik3;
using Cubetorial.Model.Skewb;

var puzzles = new[] { Rubik3Puzzle.Create(), SkewbPuzzle.Create() };
var fixtures = puzzles.Select(puzzle => {
    var state = puzzle.SolvedState;
    var sequence = Enumerable.Range(0, 30).Select(i => puzzle.Moves[(i * 7 + 3) % puzzle.Moves.Count]).ToArray();
    var states = sequence.Select(move => {
        state = state.Apply(move);
        return state.PiecesBySlot.Select(piece => new[] { piece.PieceIndex, piece.Orientation }).ToArray();
    }).ToArray();
    return new {
        id = puzzle.Id,
        slots = puzzle.Slots.Select(slot => slot.Id),
        moves = puzzle.Moves.Select(move => new { notation = move.Notation, transfers = move.SlotMoves.Select(slot => new[] { slot.SourceSlotIndex, slot.DestinationSlotIndex, slot.OrientationDelta }) }),
        sequence = sequence.Select(move => move.Notation),
        states
    };
}).ToArray();
File.WriteAllText(args[0], JsonSerializer.Serialize(fixtures, new JsonSerializerOptions { WriteIndented = true }));
Console.WriteLine($"Exported {fixtures.Length} C# puzzle fixtures to {args[0]}");
