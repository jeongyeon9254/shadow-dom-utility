export const customConsole = (text: string) => {
  const key = localStorage.getItem('review-error-key');
  key && console.log(text);
};
