import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import { TOPICS_META, ALL_QUESTION_IDS } from '../src/data/index.js';
import { STUDY_AVAILABLE } from '../src/data/study/index.js';
import { FOCUS_BLOCKS, FOCUS_ALL_QUESTION_IDS, FOCUS_META } from '../src/data/focusPlan.js';
import { prepareJavaSource, remapCompilerLines } from '../src/utils/javaCompiler.js';
import { tokenizeJavaLines } from '../src/utils/javaTokenizer.js';
import { parseInlineTokens, parseTableRow, parseRichBlocks } from '../src/utils/richTextParser.js';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'src', 'data');
const STUDY_DIR = path.join(DATA_DIR, 'study');

console.log('1. Validating 15 chapter JSONs & TOPICS_META...');
const jsonFiles = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).sort();
assert.equal(jsonFiles.length, 15, 'Expected 15 chapter JSON files');
assert.equal(TOPICS_META.length, 15, 'Expected 15 TOPICS_META entries');

let totalQuestions = 0;
const seenIds = new Set();

for (let idx = 0; idx < jsonFiles.length; idx++) {
  const file = jsonFiles[idx];
  const meta = TOPICS_META[idx];
  const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));

  assert.equal(data.topicId, meta.topicId, `topicId mismatch in ${file}`);
  assert.equal(data.themes.length, meta.themeCount, `themeCount mismatch in ${file}`);

  const fileQIds = [];
  for (const th of data.themes) {
    const countMatch = th.title.match(/\((\d+)\)\s*$/);
    if (countMatch) {
      assert.equal(
        Number(countMatch[1]),
        th.questions.length,
        `Theme title count mismatch in ${file}: "${th.title}" vs ${th.questions.length}`,
      );
    }

    for (const q of th.questions) {
      totalQuestions++;
      fileQIds.push(q.id);
      assert.ok(!seenIds.has(q.id), `Duplicate question id: ${q.id}`);
      seenIds.add(q.id);
      assert.ok(ALL_QUESTION_IDS.has(q.id), `Missing ${q.id} in ALL_QUESTION_IDS`);

      assert.equal(
        q.multiSelect,
        q.correctAnswers.length > 1,
        `multiSelect mismatch in ${q.id}`,
      );
      if (q.theoretical) {
        assert.ok(Array.isArray(q.code), `code must be an array in ${q.id}`);
      } else {
        assert.ok(Array.isArray(q.code) && q.code.length > 0, `Empty code in ${q.id}`);
        for (let lnIdx = 0; lnIdx < q.code.length; lnIdx++) {
          assert.ok(
            !q.code[lnIdx].includes('\n'),
            `Embedded newline in ${q.id}.code[${lnIdx}]`,
          );
        }
      }

      const combinedText = `${q.questionEn}\n${q.code.join('\n')}\n${q.playground?.code?.join('\n') || ''}`;
      assert.ok(!/\bLocale\.of\s*\(/.test(combinedText), `Java 19 Locale.of() found in ${q.id}`);

      for (const opt of q.options) {
        assert.ok(!/^[A-H][.)]\s+/.test(opt.text), `Option prefix leaked in ${q.id}.${opt.key}`);
      }

      if (!q.theoretical) {
        for (const step of q.compilerSteps) {
          assert.ok(
            step.line >= 1 && step.line <= q.code.length,
            `Out-of-range compilerStep line ${step.line} in ${q.id} (code lines: ${q.code.length})`,
          );
          if (q.code.length > 1) {
            assert.notEqual(
              q.code[step.line - 1].trim(),
              '',
              `compilerStep points to blank line ${step.line} in ${q.id}`,
            );
          }
        }
      }

      assert.ok(
        q.compilerSteps.length >= 3,
        `Expected >= 3 compilerSteps in ${q.id}, got ${q.compilerSteps.length}`,
      );
      assert.ok(
        Array.isArray(q.references) && q.references.length >= 2,
        `Expected >= 2 references in ${q.id}`,
      );
      assert.ok(
        q.references.some((r) => typeof r.url === 'string' && r.url.startsWith('https://')),
        `Expected at least one https:// official reference URL in ${q.id}`,
      );
      for (const step of q.compilerSteps) {
        assert.ok(
          !/opci[oó]n\s+[A-H]\b|respuesta correcta es\s+(la\s+)?\*?\*?[A-H]\b/i.test(step.explanation),
          `Hardcoded option letter in ${q.id} explanation`,
        );
        if (step.examTrap) {
          assert.ok(
            !/opci[oó]n\s+[A-H]\b|respuesta correcta es\s+(la\s+)?\*?\*?[A-H]\b/i.test(step.examTrap),
            `Hardcoded option letter in ${q.id} examTrap`,
          );
          assert.ok(
            !step.examTrap.includes('Prueba este código en el sandbox Java 17 y modifica líneas'),
            `Generic boilerplate examTrap left in ${q.id}`,
          );
        }
      }
    }
  }

  assert.equal(fileQIds.length, meta.questionCount, `questionCount mismatch in ${file}`);
  assert.ok(fileQIds.length >= 10, `${file} has fewer than 10 questions (${fileQIds.length})`);
  assert.deepEqual(fileQIds, meta.questionIds, `questionIds mismatch in ${file}`);
}

assert.equal(totalQuestions, 165, `Expected 165 questions, got ${totalQuestions}`);
const examTopicsCount = [...seenIds].filter((id) => id.startsWith('ocp17-q')).length;
assert.equal(examTopicsCount, 50, `Expected 50 ExamTopics questions, got ${examTopicsCount}`);
console.log(`   OK: ${totalQuestions} questions (${examTopicsCount} ExamTopics) across 15 chapters validated.`);

console.log('2. Validating 15 study guides & relatedQuestions...');
const studyFiles = fs
  .readdirSync(STUDY_DIR)
  .filter((f) => f.endsWith('.js') && f !== 'index.js')
  .sort();
assert.equal(studyFiles.length, 15, 'Expected 15 study guide modules');

let totalLessons = 0;
const coveredQuestionIds = new Set();
const lessonIdsByTopic = new Map();
const VALID_JAVAC_STATUSES = new Set(['OK', 'ERROR', 'RUNTIME']);

for (const sf of studyFiles) {
  const mod = await import(pathToFileURL(path.join(STUDY_DIR, sf)).href);
  const guide = mod.default;
  assert.ok(STUDY_AVAILABLE.has(guide.topicId), `${guide.topicId} missing in STUDY_AVAILABLE`);
  assert.ok(typeof guide.intro === 'string' && guide.intro.trim().length > 0, `Missing intro in ${sf}`);
  lessonIdsByTopic.set(
    guide.topicId,
    new Set(guide.lessons.map((l) => l.id)),
  );

  for (const lesson of guide.lessons) {
    totalLessons++;
    const tag = `${sf}:${lesson.id}`;
    const lessonTxt = JSON.stringify(lesson);
    assert.ok(!/\bLocale\.of\s*\(/.test(lessonTxt), `Java 19 Locale.of() found in ${tag}`);

    assert.ok(typeof lesson.analogyTitle === 'string' && lesson.analogyTitle.trim().length > 0, `Missing analogyTitle in ${tag}`);
    assert.ok(typeof lesson.analogy === 'string' && lesson.analogy.trim().length > 0, `Missing analogy in ${tag}`);
    assert.ok(typeof lesson.summaryMarkdown === 'string' && lesson.summaryMarkdown.trim().length > 0, `Missing summaryMarkdown in ${tag}`);
    assert.ok(typeof lesson.tableMarkdown === 'string' && lesson.tableMarkdown.trim().length > 0, `Missing tableMarkdown in ${tag}`);

    assert.ok(
      lesson.diagram && Array.isArray(lesson.diagram.scenarios) && lesson.diagram.scenarios.length >= 2,
      `Expected >= 2 diagram scenarios in ${tag}`,
    );
    for (const sc of lesson.diagram.scenarios) {
      assert.ok(Array.isArray(sc.nodes) && sc.nodes.length >= 3, `Expected >= 3 SVG nodes in ${tag}:${sc.id}`);
      for (const node of sc.nodes) {
        assert.ok(
          typeof node.title === 'string' && node.title.length <= 48,
          `SVG node title > 48 chars in ${tag}:${sc.id} ("${node.title}")`,
        );
        if (node.sub) {
          assert.ok(
            typeof node.sub === 'string' && node.sub.length <= 48,
            `SVG node sub > 48 chars in ${tag}:${sc.id} ("${node.sub}")`,
          );
        }
      }
    }

    assert.ok(lesson.walkthrough && typeof lesson.walkthrough === 'object', `Missing walkthrough in ${tag}`);
    const wt = lesson.walkthrough;
    assert.ok(Array.isArray(wt.steps) && wt.steps.length >= 3, `Expected >= 3 walkthrough steps in ${tag}`);
    if (!wt.theoretical) {
      assert.ok(Array.isArray(wt.code) && wt.code.length > 0, `Missing walkthrough.code in ${tag}`);
    }
    for (const step of wt.steps) {
      assert.ok(VALID_JAVAC_STATUSES.has(step.javacStatus), `Invalid javacStatus "${step.javacStatus}" in ${tag}`);
      if (!wt.theoretical) {
        assert.ok(
          Number.isInteger(step.line) && step.line >= 1 && step.line <= wt.code.length,
          `Out-of-range walkthrough step.line ${step.line} in ${tag} (code lines: ${wt.code.length})`,
        );
        assert.notEqual(
          wt.code[step.line - 1].trim(),
          '',
          `Walkthrough step points to blank line ${step.line} in ${tag}`,
        );
      }
    }

    assert.ok(Array.isArray(lesson.traps) && lesson.traps.length >= 2, `Expected >= 2 traps in ${tag}`);
    assert.ok(Array.isArray(lesson.references) && lesson.references.length >= 2, `Expected >= 2 references in ${tag}`);
    assert.ok(
      lesson.references.some((r) => typeof r.url === 'string' && r.url.startsWith('https://')),
      `Expected at least one https:// official reference URL in ${tag}`,
    );

    assert.ok(Array.isArray(lesson.sandboxCode) && lesson.sandboxCode.length > 0, `Missing sandboxCode in ${tag}`);
    for (const qid of lesson.relatedQuestions || []) {
      assert.ok(ALL_QUESTION_IDS.has(qid), `Broken relatedQuestion "${qid}" in ${tag}`);
      coveredQuestionIds.add(qid);
    }
  }
}

const uncoveredQuestions = [...ALL_QUESTION_IDS].filter((id) => !coveredQuestionIds.has(id));
assert.equal(
  uncoveredQuestions.length,
  0,
  `Unlinked questions not covered by any study lesson (${uncoveredQuestions.length}): ${uncoveredQuestions.join(', ')}`,
);
console.log(`   OK: ${totalLessons} study lessons validated (100% coverage of ${coveredQuestionIds.size}/${ALL_QUESTION_IDS.size} questions).`);

console.log('2b. Validating focusPlan.js (Modo Enfoque)...');
{
  let objectiveCount = 0;
  for (const block of FOCUS_BLOCKS) {
    assert.ok(Array.isArray(block.oracleObjectives) && block.oracleObjectives.length > 0, `Missing oracleObjectives in ${block.id}`);
    objectiveCount += block.oracleObjectives.length;
    const seenBlockQIds = new Set();
    for (const qid of block.questionIds) {
      assert.ok(ALL_QUESTION_IDS.has(qid), `Invalid questionId "${qid}" in focus block ${block.id}`);
      assert.ok(!seenBlockQIds.has(qid), `Duplicate questionId "${qid}" in focus block ${block.id}`);
      seenBlockQIds.add(qid);
    }
    for (const ref of block.studyLessons) {
      const lessonSet = lessonIdsByTopic.get(ref.topicId);
      assert.ok(lessonSet, `Invalid topicId "${ref.topicId}" in focus block ${block.id}`);
      assert.ok(lessonSet.has(ref.lessonId), `Invalid lessonId "${ref.lessonId}" for ${ref.topicId} in focus block ${block.id}`);
    }
  }
  assert.equal(objectiveCount, FOCUS_META.totalObjectives, `Expected ${FOCUS_META.totalObjectives} Oracle objectives in focusPlan.js, got ${objectiveCount}`);
  console.log(`   OK: ${FOCUS_BLOCKS.length} focus blocks, ${objectiveCount} Oracle objectives, ${FOCUS_ALL_QUESTION_IDS.length} unique questions validated.`);
}

console.log('3. Unit-testing javaCompiler.js...');
{
  // ch01-q07: package after import must NOT be stripped
  const prepPkg = prepareJavaSource('// Header\nimport java.util.*;\npackage zoo;\npublic class Tiger {}');
  assert.ok(prepPkg.fullSource.includes('package zoo;'), 'Out-of-order package must be preserved for javac');

  // Text block containing "import " must NOT be extracted as header
  const prepTb = prepareJavaSource('String s = """\nimport java.util.Date;\n""";\nSystem.out.println(s.length());');
  assert.ok(!prepTb.fullSource.startsWith('import java.util.Date;') && !prepTb.fullSource.includes('\nimport java.util.Date;'), 'Text block import must not be hoisted to header');
  assert.ok(prepTb.fullSource.includes('        import java.util.Date;\n        """;'), 'Text block import must stay inside text block');

  // Date must not collide with java.sql.Date when JDBC is unused
  const prepDate = prepareJavaSource('Date d = new Date();\nSystem.out.println(d);');
  assert.ok(!prepDate.fullSource.includes('import java.sql.*;'), 'java.sql.* must not be imported for non-JDBC code');

  // Multiline method signature (ch09-q01) must wrap as class method, not inside main()
  const prepMultiMethod = prepareJavaSource(
    'public void process(List<? extends Number> nums,\n                    List<? super Integer> dest) {\n    Number n = nums.get(0);\n}',
  );
  assert.ok(
    prepMultiMethod.fullSource.includes('class prog {\n    public void process('),
    'Multiline method must be wrapped at class level',
  );

  // Non-public main must NOT be invoked as valid entry point
  const prepPrivateMain = prepareJavaSource('class Test {\n    private static void main(String[] args) {}\n}');
  assert.ok(!prepPrivateMain.fullSource.includes('Test.main(args);'), 'private main must not be invoked');

  // Line remapping for Godbolt (/app/example.java) and trailing statements
  const prepTrail = prepareJavaSource('class A {}\nSystem.out.println(42);');
  const compiledTrailLine = prepTrail.fullSource.split('\n').findIndex((l) => l.includes('System.out.println(42)')) + 1;
  assert.equal(
    remapCompilerLines(`/app/example.java:${compiledTrailLine}: error: test`, prepTrail.lineOffset, prepTrail.lineMap),
    'line 2: error: test',
  );
}
console.log('   OK: javaCompiler.js unit tests passed.');

console.log('4. Unit-testing javaTokenizer.js...');
{
  const tbToks = tokenizeJavaLines(['String s = """', '  Hello Java 17', '  """;']);
  assert.ok(tbToks[1].every((t) => t.type === 'string'), 'Multiline text block inner line must be tokenized as string');

  const strSlashToks = tokenizeJavaLines(['String s = "/*";', 'int x = 1;']);
  assert.ok(strSlashToks[1].some((t) => t.type === 'keyword' && t.text === 'int'), '/* inside string must not start block comment');

  const lineCommentToks = tokenizeJavaLines(['// /* not block', 'int y = 2;']);
  assert.ok(lineCommentToks[1].some((t) => t.type === 'keyword' && t.text === 'int'), '/* inside // comment must not start block comment');
}
console.log('   OK: javaTokenizer.js unit tests passed.');

console.log('5. Unit-testing richTextParser.js...');
{
  const nestedBold = parseInlineTokens('**Métodos `execute*`:**');
  assert.equal(nestedBold.length, 1);
  assert.equal(nestedBold[0].type, 'bold');
  assert.equal(nestedBold[0].children[1].type, 'code');
  assert.equal(nestedBold[0].children[1].text, 'execute*');

  const italicToks = parseInlineTokens('Usa *unboxing* y 2 * 3');
  assert.ok(italicToks.some((t) => t.type === 'italic' && t.children[0].text === 'unboxing'));

  const row = parseTableRow('| `catch (SubEx | SuperEx e)` | No | Desc |');
  assert.equal(row.length, 3, 'Table row with | inside backticks must split into 3 cells');
  assert.equal(row[0], '`catch (SubEx | SuperEx e)`');

  const blocks = parseRichBlocks('#### Subtitulo\n\n---\n\nTexto');
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['heading', 'hr', 'p'],
  );
}
console.log('   OK: richTextParser.js unit tests passed.');

let hasJavac = false;
try {
  execFileSync('javac', ['-version'], { stdio: 'pipe' });
  hasJavac = true;
} catch {
  hasJavac = false;
}

if (hasJavac) {
  console.log('6. Verifying representative questions with real javac --release 17...');
  const checks = [
    { id: 'ch01-q07', expectCompile: false },
    { id: 'ch03-q03', expectCompile: false },
    { id: 'ch04-q01', expectCompile: false },
    { id: 'ch09-q01', expectCompile: false },
    { id: 'ocp17-q31', expectCompile: true },
    { id: 'ocp17-q38', expectCompile: true },
    { id: 'ocp17-q44', expectCompile: true },
  ];

  const byId = new Map();
  for (const file of jsonFiles) {
    const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
    for (const th of data.themes) {
      for (const q of th.questions) byId.set(q.id, q);
    }
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ocp-ci-'));
  try {
    for (const chk of checks) {
      const q = byId.get(chk.id);
      const { fullSource } = prepareJavaSource(q.playground.code.join('\n'));
      const qDir = path.join(tmpRoot, chk.id);
      fs.mkdirSync(qDir, { recursive: true });
      const srcPath = path.join(qDir, 'prog.java');
      fs.writeFileSync(srcPath, fullSource, 'utf8');
      let compiled = true;
      try {
        execFileSync('javac', ['--release', '17', '-encoding', 'UTF-8', srcPath], { cwd: qDir, stdio: 'pipe' });
      } catch {
        compiled = false;
      }
      assert.equal(compiled, chk.expectCompile, `javac --release 17 expectation failed for ${chk.id}`);
    }

    let compiledSandboxCount = 0;
    for (const sf of studyFiles) {
      const mod = await import(pathToFileURL(path.join(STUDY_DIR, sf)).href);
      for (const lesson of mod.default.lessons) {
        const { fullSource } = prepareJavaSource(lesson.sandboxCode.join('\n'));
        const lDir = path.join(tmpRoot, `study-${lesson.id}`);
        fs.mkdirSync(lDir, { recursive: true });
        const srcPath = path.join(lDir, 'prog.java');
        fs.writeFileSync(srcPath, fullSource, 'utf8');
        try {
          execFileSync('javac', ['--release', '17', '-encoding', 'UTF-8', srcPath], { cwd: lDir, stdio: 'pipe' });
        } catch (err) {
          const stderr = err.stderr ? err.stderr.toString('utf8') : err.message;
          assert.fail(`sandboxCode failed javac --release 17 in ${sf}:${lesson.id}:\n${stderr}`);
        }
        compiledSandboxCount++;
      }
    }
    console.log(`   OK: ${checks.length} question checks + ${compiledSandboxCount} study sandboxCode snippets compiled with javac --release 17.`);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
} else {
  console.log('6. Skipping javac --release 17 checks (javac not in PATH).');
}

console.log('ALL VALIDATIONS PASSED!');
