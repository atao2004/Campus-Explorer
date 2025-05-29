import { IInsightFacade, InsightDatasetKind, InsightResult, NotFoundError } from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { clearDisk, getContentFromArchives, loadTestQuery } from "../TestUtil";
import { InsightError } from "../../src/controller/IInsightFacade";
import { ResultTooLargeError } from "../../src/controller/IInsightFacade";

import { expect, use } from "chai";
import chaiAsPromised from "chai-as-promised";

use(chaiAsPromised);

export interface ITestQuery {
	title?: string;
	input: unknown;
	errorExpected: boolean;
	expected: any;
}

describe("InsightFacade", function () {
	let facade: IInsightFacade;

	// Declare datasets used in tests. You should add more datasets like this!
	let sections: string;
	let emptywhere: string;
	let overSections: string;
	let equalSections: string;

	before(async function () {
		// This block runs once and loads the datasets.
		sections = await getContentFromArchives("pair.zip");
		emptywhere = await getContentFromArchives("1_row.zip");
		overSections = await getContentFromArchives("5001_sections.zip");
		equalSections = await getContentFromArchives("5000_sections.zip");
		// Just in case there is anything hanging around from a previous run of the test suite
		await clearDisk();
	});

	describe("AddDataset", function () {
		beforeEach("fresh facade & empty disk", async () => {
			await clearDisk(); //
			facade = new InsightFacade(); //
		});
		// invalid dataset ids
		it("should reject with  an empty dataset id", async function () {
			try {
				await facade.addDataset("", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should reject with a whitespace id", async function () {
			try {
				await facade.addDataset(" ", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should reject with  an underscore in dataset id", async function () {
			try {
				await facade.addDataset("hi_hi", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should reject with  an underscore somewhere in dataset id", async function () {
			await expect(facade.addDataset("hi_hi", sections, InsightDatasetKind.Sections)).to.eventually.be.rejectedWith(
				InsightError
			);
		});

		it("should reject duplicate id", async () => {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			try {
				await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError); // idk
			}
		});
		//valid dataset id
		it("successfully adds a valid sections dataset", async () => {
			const ids = await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			expect(ids).to.deep.equal(["ubc"]);
		});

		//content

		// empty string
		it("empty content string", async () => {
			try {
				await facade.addDataset("abc", "", InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		// not base64
		it("not in base64", async () => {
			try {
				await facade.addDataset("abc", "notbase64", InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should reject a non-zip file", async () => {
			try {
				await facade.addDataset("abc", Buffer.from("hello").toString("base64"), InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("valid zip, no courses", async () => {
			const content = await getContentFromArchives("invalid_course.zip");
			try {
				await facade.addDataset("abc", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		// it("non existant zip", async () => {
		// 	const content = await getContentFromArchives("wtf.zip");
		// 	try {
		// 		await facade.addDataset("qbc", content, InsightDatasetKind.Sections);
		// 		expect.fail("Should have thrown!");
		// 	} catch (err) {
		// 		expect(err).to.be.an.instanceOf(InsightError);
		// 	}
		// });

		it("valip zip, valid course, but empty", async () => {
			const content = await getContentFromArchives("empty_course.zip");
			try {
				await facade.addDataset("abc", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("valid zip, valid course, but empty", async () => {
			const content = await getContentFromArchives("empty_course.zip");
			//await facade.addDataset(aubc", content, InsightDatasetKind.Sections);
			try {
				await facade.addDataset("abc", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("3 courses with one course is a readme.txt", async () => {
			const content = await getContentFromArchives("readme.zip");
			//await facade.addDataset("ubc", content, InsightDatasetKind.Sections);
			try {
				const ids = await facade.addDataset("abc", content, InsightDatasetKind.Sections);
				expect(ids).to.deep.equal(["abc"]);
			} catch (err) {
				expect.fail(`addDataset should not have thrown, but threw ${err}`);
			}
		});
		it("only one course is a readme.txt", async () => {
			const content = await getContentFromArchives("readme1.zip");
			//await facade.addDataset("ubc", content, InsightDatasetKind.Sections);
			try {
				await facade.addDataset("bbc", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("only one valid section, rest is junk", async () => {
			const content = await getContentFromArchives("only_one_valid_section.zip");
			try {
				const ids = await facade.addDataset("uoft", content, InsightDatasetKind.Sections);
				expect(ids).to.deep.equal(["uoft"]);
			} catch (err) {
				expect.fail(`addDataset should not have thrown, but threw ${err}`);
			}
		});

		it("should reject a dataset with valid zip and sections but in non-courses folder", async () => {
			const content = await getContentFromArchives("non_courses_folder.zip");
			try {
				await facade.addDataset("uofQ", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should reject a dataset not using 'result' key", async () => {
			const content = await getContentFromArchives("no_result.zip");
			try {
				await facade.addDataset("uofQ", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("valid zip, valid course", async () => {
			const content = await getContentFromArchives("pair.zip");
			const ids = await facade.addDataset("1bc", content, InsightDatasetKind.Sections);
			expect(ids).to.deep.equal(["1bc"]);
		});

		it("valid zip, not JSON course", async () => {
			const content = await getContentFromArchives("not_json_course.zip");
			try {
				await facade.addDataset("2bc", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("valid zip, not courses folder inside", async () => {
			const content = await getContentFromArchives("not_courses_path.zip");
			try {
				await facade.addDataset("2bc", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		// one valid course file, one invalid course file
		// one valid section, one invalid section
		// test 0 valid sec and 1 valid sec, and 1 valid sec+ 1 invalid sec
		it("one valid course, one invalid course", async () => {
			const content = await getContentFromArchives("two_courses.zip");
			try {
				const ids = await facade.addDataset("wow1", content, InsightDatasetKind.Sections);
				expect(ids).to.deep.equal(["wow1"]);
			} catch (err) {
				expect.fail(`addDataset should not have thrown, but threw ${err}`);
			}
		});
		it("should not reject counter-intuitive empty string field in section", async () => {
			const content = await getContentFromArchives("empty_string_field.zip");
			try {
				const ids = await facade.addDataset("wow", content, InsightDatasetKind.Sections);
				expect(ids).to.deep.equal(["wow"]);
			} catch (err) {
				expect.fail(`addDataset should not have thrown, but threw ${err}`);
			}
		});
		it("should not reject data type mismatch in section (string->number)", async () => {
			const content = await getContentFromArchives("data_type_mismatch.zip");
			try {
				await facade.addDataset("uofA", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should not data type mismatch in section part 2(number -> string)", async () => {
			const content = await getContentFromArchives("data_type_mismatch_1.zip");
			try {
				await facade.addDataset("uofB", content, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		//kind argument
		it("should reject with invalid kind", async () => {
			try {
				await facade.addDataset("u2c", sections, "invalid" as InsightDatasetKind);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
	});

	describe("removeDataset()", () => {
		beforeEach("fresh facade & empty disk", async () => {
			await clearDisk(); //
			facade = new InsightFacade(); //
		});

		it("should reject removal of an empty id", async () => {
			try {
				await facade.removeDataset("");
				expect.fail('removeDataset("") should have thrown InsightError');
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
		it("should reject removal of id with only spaces", async () => {
			try {
				await facade.removeDataset("  ");
				expect.fail('removeDataset("  ") should have thrown InsightError');
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
		it("should reject removal of an underscored id", async () => {
			try {
				await facade.removeDataset("ub_c");
				expect.fail('removeDataset("ubc_c") should have thrown InsightError');
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject removal of an id that was never added", async () => {
			const content = await getContentFromArchives("pair.zip");
			try {
				await facade.addDataset("ubc", content, InsightDatasetKind.Sections);
				await facade.addDataset("ubc1", content, InsightDatasetKind.Sections);
				await facade.addDataset("ubc2", content, InsightDatasetKind.Sections);
				await facade.removeDataset("ubc3");
				expect.fail("removeDataset(nonexistent) should have thrown insighterror");
			} catch (err) {
				expect(err).to.be.instanceOf(NotFoundError);
			}
		});

		it("should remove a dataset that was previously removed", async () => {
			const addResult = await facade.addDataset("fdsa", sections, InsightDatasetKind.Sections);
			expect(addResult).to.deep.equal(["fdsa"]);

			const removeResult = await facade.removeDataset("fdsa");
			expect(removeResult).to.equal("fdsa");

			try {
				await facade.removeDataset("fdsa");
				expect.fail("Second removeDataset should have thrown NotFoundError");
			} catch (err) {
				expect(err).to.be.instanceOf(NotFoundError);
			}

			// // 4) any queries on that dataset should also fail
			// try {
			// 	await facade.performQuery({ WHERE: { IS: { dept: "CPSC" } }, OPTIONS: { COLUMNS: ["dept"], ORDER: "dept" } });
			// 	expect.fail("performQuery should have thrown insighterror");
			// } catch (err) {
			// 	expect(err).to.be.instanceOf(InsightError);
			// }
		});
		it("Should successfully remove multiple valid id datasets", async () => {
			try {
				await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
				await facade.addDataset("ubc1", sections, InsightDatasetKind.Sections);
				await facade.removeDataset("ubc");
				await facade.removeDataset("ubc1");
				return facade.listDatasets().then((ids) => {
					expect(ids).to.deep.equal([]);
				});
			} catch (err) {
				expect.fail(`addDataset should not have thrown, but threw ${err}`);
			}
		});

		it("should allow re-adding a dataset after removal", async () => {
			// add → remove → add again should succeed
			try {
				await facade.addDataset("qwerty", sections, InsightDatasetKind.Sections);
				await facade.removeDataset("qwerty");
				const secondAdd = await facade.addDataset("qwerty", sections, InsightDatasetKind.Sections);
				expect(secondAdd).to.deep.equal(["qwerty"]);
			} catch (err) {
				expect.fail(`addDataset should not have thrown, but threw ${err}`);
			}
		});

		it("should return an empty list if there are no datasets added", async () => {
			return facade.listDatasets().then((ids) => {
				expect(ids).to.deep.equal([]);
			});
		});

		it("should list multiple datasets with their ID, kind, and number of rows", async () => {
			const content = await getContentFromArchives("1_row.zip");
			const content2 = await getContentFromArchives("2_rows.zip");
			try {
				await facade.addDataset("ubc3", content, InsightDatasetKind.Sections);
				await facade.addDataset("ubc2", content2, InsightDatasetKind.Sections);
			} catch (err) {
				expect.fail(`addDataset should not have thrown, but threw ${err}`);
			}
			const list = await facade.listDatasets();
			// We expect exactly two entries, but order may vary:
			expect(list).to.have.length(2);
			expect(list).to.deep.include.members([
				{ id: "ubc3", kind: InsightDatasetKind.Sections, numRows: 1 },
				{ id: "ubc2", kind: InsightDatasetKind.Sections, numRows: 2 },
			]);
		});
	});

	describe("PerformQuery", function () {
		/**
		 * Loads the TestQuery specified in the test name and asserts the behaviour of performQuery.
		 *
		 * Note: the 'this' parameter is automatically set by Mocha and contains information about the test.
		 */
		async function checkQuery(this: Mocha.Context): Promise<void> {
			if (!this.test) {
				throw new Error(
					"Invalid call to checkQuery." +
						"Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
						"Do not invoke the function directly."
				);
			}
			const { input, expected, errorExpected } = await loadTestQuery(this.test.title);
			let result: InsightResult[] = [];
			try {
				result = await facade.performQuery(input);
			} catch (err) {
				if (!errorExpected) {
					expect.fail(`performQuery threw unexpected error: ${err}`);
				}
				if (expected === "ResultTooLargeError") {
					expect(err).to.be.instanceOf(ResultTooLargeError);
				} else if (expected === "InsightError") {
					expect(err).to.be.instanceOf(InsightError);
				} else {
					expect.fail("Unexpected error");
				}
				return;
			}
			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}
			expect(result.length).to.equal((expected as InsightResult[]).length);
			// order doesnt matter
			expect(result).to.have.deep.members(expected as InsightResult[]);
		}

		before(async function () {
			await clearDisk();
			facade = new InsightFacade();
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", sections, InsightDatasetKind.Sections),
				facade.addDataset("ds1", sections, InsightDatasetKind.Sections),
				facade.addDataset("ds2", sections, InsightDatasetKind.Sections),
				facade.addDataset("emptywhere", emptywhere, InsightDatasetKind.Sections),
				facade.addDataset("boundary", equalSections, InsightDatasetKind.Sections),
				facade.addDataset("slightlyOver", overSections, InsightDatasetKind.Sections),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset failed to be added. \n${err}`);
			}
		});

		after(async function () {
			await clearDisk();
		});

		// Examples demonstrating how to test performQuery using the JSON Test Queries.
		// The relative path to the query file must be given in square brackets.
		it("[valid/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
		it("[valid/complex1.json] Complex query with multiple columns and conditions", checkQuery);
		it("[valid/wildcard_ends_with.json] wildcard_ends_with", checkQuery);
		it("[valid/wildcard_start_with.json] wildcard_start_with", checkQuery);
		it("[valid/wildcard_good.json] wildcard_good", checkQuery);
		it("[valid/5000.json] 5000 rows should pass", checkQuery);
		it("[valid/no_string_in_IS.json] no_string_in_IS", checkQuery);

		// fail
		it("[invalid/invalid.json] Query missing WHERE", checkQuery);
		it("[invalid/two_datasetswhere.json] where has two datasets", checkQuery);
		it("[invalid/random_column.json] two datasets in column", checkQuery);
		it("[invalid/nope.json] nothing in input", checkQuery);
		it("[invalid/order_outside_columns.json] nothing in input", checkQuery);
		it("[invalid/two_datasets_ref.json] Query referencing two datasets", checkQuery);
		it("[invalid/non_existant_ds.json] Query referencing two datasets", checkQuery);
		it("[invalid/malformed.json] Query with extra top-level key", checkQuery);
		it("[invalid/wildcard_invalid_notstring.json] Query with wildcard invalid not string", checkQuery);
		it("[invalid/wildcard_invalid1.json] wildcard_invalid1", checkQuery);
		it("[invalid/wildcard_invalid.json] wildcard_invalid", checkQuery);
		it("[invalid/bad_format.json] Query exceeding 5000 rows", checkQuery); // might also need to add exactly 5000 and 5001
		it("[invalid/5001.json] Query for 5001 rows", checkQuery); // 5001
		it("[invalid/eqinvalid.json] eqinvalid", checkQuery);
		it("[invalid/eqwrongkey.json] eqwrongkey", checkQuery);
		it("[invalid/isinvalid.json] isinvalid", checkQuery);
		it("[invalid/iswrongkey.json] iswrongkey", checkQuery);
		it("[invalid/gtnotnum.json] gtnotnum", checkQuery);
		it("[invalid/or_not_arr.json] or_not_arr", checkQuery);
		it("[invalid/non_exist_field.json] non_exist_field", checkQuery);
		it("[invalid/order_outside_columns.json] order_outside_columns", checkQuery);
		it("[invalid/missing_options.json] missing_options", checkQuery);
		it("[invalid/nocolumns.json] nocolumns", checkQuery);
		it("[invalid/random_column.json]random_column", checkQuery);
		it("[invalid/no_where.json] Query with no_where", checkQuery);
		it("[invalid/isnotastring.json] Query with isnotastring", checkQuery);
		it("[invalid/too_many_results.json] too_many_results", checkQuery);
		it("[invalid/two_datasetswhere.json] two_datasetswhere", checkQuery);
		it("[invalid/no_options.json] no_options", checkQuery);
		it("[invalid/ORempty.json] empty OR", checkQuery);
		it("[invalid/emptyNot.json] empty NOT", checkQuery);
		it("[invalid/emptyLT.json] empty LT", checkQuery);
		it("[invalid/ISempty.json] empty IS", checkQuery);
		it("[invalid/column_empty_string.json] empty column string", checkQuery);
		it("[invalid/negatedinvalid.json] negateinvalid", checkQuery);
		it("[invalid/emptyinput.json] emptyinput", checkQuery);
		it("[invalid/not_obj_where.json] not_obj_where", checkQuery);
	});
});
