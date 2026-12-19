/**
 * Check if a value is a plain object (excludes arrays and null).
 * Returns true only for plain objects, false for arrays, null, or other types.
 * @param {any} value The value to check
 * @returns {boolean} Returns true if value is a plain object, false otherwise
 * @example
 * ```js
 * import isObject from '~/utils/isObject';
 * 
 * isObject({});          // true
 * isObject({a: 1});      // true
 * isObject([]);          // false (array)
 * isObject(null);        // false
 * isObject('string');    // false
 * ```
 */
export default (value: any): boolean => {
  if (value === null || typeof value !== 'object')
    return false;
  // Plain objects only: object literals and Object.create(null), not arrays, Dates, Maps or class instances
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}