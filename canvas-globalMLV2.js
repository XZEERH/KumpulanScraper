#!/usr/bin/env node
'use strict';

/**
 * Name: Canvas Top Global ML V2
 * Creator: Razeerh
 * Type: Canvas
 * Description: Ya intinya canvas
 * Note: Cara pemakaian nya "Upload foto kamu|Nama|Angka Top Global|rank|total pertandingan|" , bagian rank opsional kalo gk diisi otomatis rank dipilih acak, btw kalo gk rapi/gk sesuai, atur aja sendiri
 **/

const zlib = require('node:zlib');
const fsp = require('fs/promises');
const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const WIDTH = 720;
const HEIGHT = 1265;
const FONT_NAME = 'GlobalMLJost';

const TEMPLATE_URL = 'https://www.image2url.com/r2/default/images/1796789695491-84f2e509-ff0f-4b26-a57d-199ff214baa9.jpg';
const GLOBAL_BADGE_URL = 'https://www.image2url.com/r2/default/images/1796816624084-ffb9c367-37f0-4d3b-85b4-b6dfb0de5936.jpg';
const RANK_URLS = {
  mythic: 'https://www.image2url.com/r2/default/images/1796789037108-eed3975f-3831-45bf-8985-fe43a083f6f4.jpeg',
  honor: 'https://www.image2url.com/r2/default/images/1796789150604-af402119-78b6-4da0-b2c5-884e01eb4e07.jpeg',
  glory: 'https://www.image2url.com/r2/default/images/1796789213008-e69ec89b-0691-46a8-aeee-cc542bc91f28.jpeg',
  immortal: 'https://www.image2url.com/r2/default/images/1796789254011-c9a6f971-4567-4464-bde6-33fe6fe78b70.jpeg'
};

const RANK_ALIASES = {
  mythic: 'mythic', myth: 'mythic', m: 'mythic',
  honor: 'honor', honour: 'honor', h: 'honor',
  glory: 'glory', g: 'glory',
  immortal: 'immortal', imo: 'immortal', immo: 'immortal', i: 'immortal'
};

const PHOTO_WINDOW = [
  [155, 220], [560, 220], [564, 780], [556, 800], [535, 820], [505, 840],
  [448, 880], [384, 920], [360, 940], [336, 920], [272, 880], [215, 840],
  [185, 820], [166, 800], [157, 780]
];

const FONT_B64 = 'G9veBePYJG4bAEB9vmbZzCikJHVLVC0T6BQxoboN+0S0lqM2zDB+PCwfIVzIp1mi4/6uo02YCFktKHghFIRQELX//zebaZeD5XXNXiiuto7ccDxACNQhUBKNWc0WAGLUhjOwbeRPcvJCxfNTnb33JX2B5TSGsINYhRFKQCHglh2nAGRLQ6/TekYkIes0O5QuVECtIgkJIdEkYTC2cCVm7bRmO+nn29KKX6/t91oL7+cp3f7PuTdpumeZJJOtSSaTZNIsTZpJMm2aLlsoTYERGyhVqEtdWEQUV9QHbssXF6zbe9gHuOGy8XCrPBapfVp0r4plc0Hc0YfI55FJAKTXV7YbbGM8C0hRLbdouuYrnfXXLgqNJWM8aLwBJjMRb2bD3UnCm1KWqkoqd1e3BAoGYZyE8TMMM94xwQHbQ5eqG6nVYsDGE6LNhBQBm12DdyLeFKJnfkjhvqcfDifvP82//bkc/+Wab/8WD7dbMltqWRXkAm6KTBph7nW/7qufTu9ObVid0ZGuKDKua4wJOdb84tgv8zu56JOQfLW3wXGcJXghElSSur78jP3y6DC2tLVf+zuPEJVMEfFliISc9Q8KAgoJPOjYrtsnld2PoJJAyY695qwY+kdoiA+CUJeOp+fb/+lYdiXYMuD1nn2jiRZoLlhJYFTf/vbV7x85Wx50Feg0dvroWU/UvvM/CNeDQLmJ5+fOAgqBMgF/4rTFE67dUSYTSv0CB7877oGzene0gZ4HGky6uTB8S6C0gEWjV5i0O29Rqzkb8yDrdfC7/NHh/Zm49MGOEPDAqzN99KJZVpktoEaAf4NW3tXtR3BlQDdtGjb1EgnQIKDM/zwtmRS8/w4Q+wkL7VTqjo3eAyCUSpGOgBgAYBjSH0h/WTZCYEW4nTA18RBL2ZDvzjH1PAkwssCrlbwHAl+nHkm+HDg60yFqcby3btuRq9898M7I9GZ/4tw3AFdWl10cAT4dXUP90qsuL3jPIIYEMn8LyxxIFTosnDhpnoA/BI2qkohMPBzCVKoDAu4DM4X0MNhewLNyepgA2L02COg6uwiNIKFMucUvYz9Hywx1GDOtVg0OQqqYzg5eLS0sw1MLdpaelTHqQ4UIjeiDa9ehrx/KTJwzfiqZ00bPm0EZPPh7WlgpM7Fbtrlz68hkzpsxfzpxzYx4qJFDcEvCR4lFvFs6WXNg3xfXKEnU0ixu6VbIbrHClmGZlmXZloZhrGUbKKEEESDKvTjkhYF3Wd8hKu1NHGjEefpARw2mHehRlH4HBihOEznI+eXaCGJkIy3UV6kkOSIsADVSBp57a/f83vz9WH7n+sWNy4e/eu1+v0m+h5X55ctXH5TS83fXV7l77/otc48oCoYsFU0D6ZyVqF9PJ4ypM+i30Ey5E5fe/uRdgYcgcSkmkP674HInCbLc3PLWjcsXQ6L9QZxz7Zb4WiRA47ehb9+zRPHq9ayWDy4IFw1KiNdNvsTgnnw3IUL5epO8cx/wiU/ersIiew96+d/LXdB98yOYUl6Z6qNF2qCfrIaNtF32h0u4+W6L+8zL9Op5Q7013lrv+0DhQJfAksDuwBeBVLBRcGnwbCgrNCA0O/Rk6LXQjtCZ0E0/7rfw+/gL/df9Q/6N8Ey4YrgXHodvhW8NvxTeGT4fCUUqRFqR85EHI1ejhaN9o2tjFmsZeyD2TOxALJkmpl1NG037OD4H89VLq7dpjdpbtNO6qK5d16e7UHeD7nHdB7qTemFusf4F/ZcGo2Ge4RzDcsMawyOGbYZ3DVOGrw2/Gk4yLFMX72MuYjYwzzO7mINGtdFrnGe8zThh/N3Em7pNS013mjaZ3jeXmt2pS8w3m98yT7OlbJadx17E3sFuZj+y6CyS5UbLPy3vWApWizVtHbBeYr3LutP6mfV/trpcm22e7SbbDtt+2zE7a4/ac/Yr7E/YP3CUOfoc1zneqWFrLqx50ynAa51/ubKuJ92z7p573/0Bp+E60Be4t7i/PCb2ABvjVfxs/Ef4/3oH5W/yFnxBZbey22/wX0n8tUCTS+RzwrcIPyH8jvDPgdJAA7VA3aF+JLCvVlPrqm2lF+hz9AP69dodtd8GOWbMvBzcEvwuBIfmsx+GjoRN7g73i+HxcDFi8Jv8S5EXItN1qbqx8N11n4luit8f/W/sSEwfC0m+dE36KLY99lu9Kj8pf2/913FCURRHCZVryhvxkfiG+HPx1+O74/vjx8TTYo96Xb2vvi4+Ib4n/phoVn8xSZLN2kPt55OHk59NWfpI39NfTL2YOiiFxsR40nhRelI62tCuvdhwX8NTDW83qhpz5g82Tqar02HrgvVa+rH0W+kv0oWmdFNPfVL/qOntps+bfsnkM/32rv1S5onMtszeZtAsNFYbbzb/fvMXWhRn7Fxx7juvtLzY8lbLVy2/t6ZaW91V94p7332+9bnWT9rK2qxtM5oftT3T9l072lJbB+2fdJR1WDtmtD/qeKnjaCfXcTrf0bm/89euTNf87stdu7rd3lxvx9vQvbf7p2zXf8r/kexb2cMzKoEb3A9+aMZYj6lnVu9u71dnVs88e/79XrZ3Vf8zOW/wfh/pu3g4M+vvs8tmm2Zzi/yitRgs5tXVxb24Ox6Op+PrJ//kln7y7R5FoYd/JKI56h9dxTzchYfwFN7GAZbSziQHy2eWn1n+Oz/mUZ1U38rrelhP6TXt1uff6as/nIG8tzbJ38mt+Z+cyt8qX4kK1s+s36zb6tH63cdt9xnzR/yMd/iwv9DHW+jL+61WpjZPz+QcXXrP25f2xf3jQDX+0j051wMesf2m7tRPD4szf+zKk9+zFSzf3u039e8RjSzzyET3jTwzquSo+WDPmHJmYApuLxD/1/huVhHEB9KoTWNWaIUetQwrYQ3thH3qPOe7mCvsqrjH3Tturzs4aBWqqKpaxahsKl4VVaVVnao5qtNUp6sWOW93rnf+1z3rTrhzbtiNIYRbdlvuBtJ133Zf7b7d/cPuX+E86DYGeQ57TnlOe5KenAf2sFgPO4ddrpwuWotFAACoAnckBmkYxfuIgViIRMbJFxRoCS2nBuoXA2DrlSqdyqiyq7yqmKpJ1aWSL+4znWvAH5OfdmfcBTdyT8lt3vMy9xpHCObGZcElSff/38SaFlMBqDEAYwCS/6TqQ3KIMlgZpPRVWuX/kv9JwbyC2fkP5N8F+Qsgf2n+MigIFfj53+Z/DpD3JeQ9kfc4AOS9nLc6b03eM3n35GXkFcqL/EfHQ41ufHmj3YGbuTdy34fcq7mXcs/nHs59JndN7tJPWtpYBMDtwMuqAnbTvgCwr1hObh+BfQLOxRjBfrE/wHkAzoy0B0hJVtAkndDWZ5l/82ijLmmL3tG7OqD3dUSv67DO6KiO6VN9os90ShdxpBEnk2zKUJZKVCFBPRrQhKa0ojNd6EovBjCE8UxgOjOYq/d0Vmv1l17Tv6xlOzvYxwFOcZoLXOIjPuEzbvI53/Arv/E7/5CUKU1xZSlbJbRO57Vef2M6qZ/1i37Vb7qgy4YFNEj79LlFLaiU+fpQK7RS/+gbXdFVc1quwdqvVVqtNTr9KcO/s+ITZiHpFKEoxShOVapRnRosohmtaUNb2tFeH7OYoQxjOCOYyRKVZh3r2cBGNrFZZdjJQQ5xmCNc5gpXuaayfMG3fMf3/MCP+kjl5OQpoKCKqLyKEmELUbYSYxuF2MUt7KYwe8hgL1nsZ6kqUIKjlOQYpThODicozUnKcYbynKUC56jIeSpzkWWqSE2uU4v3qc0H1OFDblUllqsydfmY+nyqKjQkl0bcoDF5rFBVVqoazfmSFnxFS75WdVapBh34iY78TCd+YbVq0o0/6M6f9OAvevMvffiPvvxPP/IZSIpBgjWqxUiFGCWf0QozRhHGKso4xZiodGapGLOZp5LMVykWKIee/E1/ChgsqcBkZp6S+o8neJSXuI/7eYiHeYTHeFwJ1VU91VdDNVJTNVNztVArtVZLdWWSCjFZtzBFhZmqDKYpkzkqrm3arl3aoZ3arYM6pGv6Wh/A6/v9K5DAWPyV/ZTxI4Kmjp8zA//VOfACr9Ij2pp9RO+Gq0Q6cZZVqZuu/v/uqiC1MbiXnQ/Krz0f7CbU9BQFTgZN5m1MnSdEoTo15Z0cZaJlc3NSb26rTaR2Z8VSP0g4HOmpo2AgxzKHk4gMEtGETFnOlKWXsl+z2V/ClN26gnImS52nCjls9ywN2bhcygnsU57XhEqxEPl5I/vZRvbwDyQ0Eh0iV3ab2caaPS+C5iweBsoiRhkqEifB7kzqbS2LBjQim1Z0pBidL+6yDGDl3kOsXJ7pzKQSs+Guylx3NRa7q7PUXYOV5WtyJ/dQi/tYonYTdXkc7vo85W7AM+Ub8hyv0Ig3P7cteZt3acVadtCWA5ykJ6c5zWAucJEhfMSnDOMmPzOKX/mLGfzDP8yTyZj/aBhhQahikd1YCZYoR6VZqnJczHJVKmaFqhSzUjWLWaXEP2qsVj01Z41aqRX3q4268IC6qzdPqq/68pwGaDDPa5qm8bJmaQ6vaIt28roO6ADv6pRO8Z7O6CxrdVEXWa9/9C8b9L/+Z5MKzNhsvvnstDTLZhdGZxwxPOJk4ChLRRwJEsRoRUccXeiCYwADiBgNoj64g8xgEbthJBFkIZhnesKxGm7HnczrgecDC1qccDwPt+OF8hFe5CWCvOx2vOIOsvbW+OxgL2I/JxGnOYfY/TGxgb7G+IafEb/CbfzWUvzOX5gD0IdpINQxi7CyVZSQDyxsPTPToYD//tfH1FAN8dRITZCaqilhNVMzfDVXc8wTYAO3w9Re7ZE6qGPt7qRO5buoKyF1U7dEd3XvL99DPTD1Um93Xw0YfaAG4muQBhPQLM0i6B4MlA3osI7g+awSz/wGozVOH+/FhPVvMQGlogTcA4LDWOC5nYWaBticMsSchMbSWgdGYAAajMEoCMvTccgMZhJ1FUZZxE9mDQSNBbqVA9zF3YS4Z2dRh2EgEeFhsFBLwQgMAPOBxZyHIRiFYWgs0nBAPiov3uFdjO1uscPtOFAnjlaEHyyOl53GJ3yKDwXjLFgL0MEg8CdlE6zxlUPF+CodJdSUUNBB/8Kl+mpAsC5IRUAH/MY2OLXDLs5nlTjzG1RLp87qQrD39bh7qhdqZeB8BAUd89oahJbMIqzZezEhzYkSqxToMa/FWQwwDAPMGh160IMe9Bod6CY+5vnhZ5+sA/UrX4dsz0Fg0lMge8Hv1LFn6DQQ2N3eA3k8fzqLJ5zgcBX3goNgCkxq+/Y3dXK0eC92J0mQH4F2Rl2Q2lrGk2WGQL15QR5KMT7cXvBPM/B0+gjKnzPkUsi9qtaBmu6HchcJPeF6UD8eB9oydDuoyVNYPvD763bkPVDjj9ZEi7/boH4peUgyCbINYCADdHgNvM11yHolxp2dKoCrcKtBTRZBxtK4JdF8H5TToJeoQ0NMqT3HV5sEiPVUCwFN8gliF8ipk70SimpSKGPZ7VLsMsRD4MTv4htJ0mS1H5x7kDS8F2gSnRDo+CiqglyZ4l5UQa6q+HXMb3cVvwf7wCfg26YCnCzuwu74GmRLOAw5YASu2pyrpEuFJ88DvDtN9kAe55MDLlBXWo/3g2ua1mI4Cupk8Ttc1PtAOY0iqdcA6kkIrxRuAsDXHm8StMOSJPS4RnCSNohrCVhbVo0qGJSC7BqvS8sVfyfXkLWq2puAl40sxVAdviOaVXA35NSLHDe1tRDwc7iNAPg5ZIwDGUFPNmN1lJMhUJOk7Yia1tE8C6h1JEkvvEaUm9R3EPfO5RJyR790c5W+8UP2Q5z8mA6XhF/BiGYwArwCN3mZJAMEWvadWCMYiQcyNgMjSVjHqrQzKQVdPgcrgQ3MAgbgBwmQVnpwIzgFD+EgVmzAZOQPcFJRSrjwMnADGG4cxIvnAHaw4P55aQZLO+dOyRdZaW8l1cGpaqgi/62lS53kiIteILU66Tkusl8eiOCEOifPSVXo+SgJH4M6liGzydq3TreqRCkYLHVimOFSI0oQL9tkC4EnvzlVS53q7yfDGpD1kZuBbCKOXzH4ahIDmcQiCKA0KwUCD541mWGSZrCDwgxhAjKQel3uJjWMPUgEMpMoaO9zB2RkgOEoJbV11QE9BE7SQaas9gJo14KH8sX3QD9KtTXRPUAAtLN0Ly/D5B7gyQDzQE4ZrkXEi2k7DhAhv4KZDPgMJHAaaAM+oGXa/Y1/AycqvGwrtOOVkIsPBgDgQZCrzNOGNMjKPWkKyx7JDD5cBHNQBTrqhkBM2sPgrl8kJYZhf9AQtWmq1RcegIAagKwlB4BCFYDECZzEsKyIKErS/XipU3n34atKzx+avqm8OXRh6cdyvnLYeJQcKHDHDQCUoIB+abnJoA+nEGUlgWbTyi2REarzRJ4ecY7SPZO4EGOf0YncQeTegVEnfHLazPpZKVyMK5Yr3z4aD8v1DlFv3RUIcHUWQe3vlERKV5WUWYzrukEeKeE9AsR7jpTc0G+faPKo2chy/rw16CqtO2WvNtpYl8UccXNvl9d31MKwFpPndMhiqWaqTV5QyYC3H7cVfNoUo4QarUqkHkc0aaojGWYjZ2bdSNrMTcx5yuNmbicZUn6PbyhiE6nilMlYMh2iSdcqkG7cT0XijJuDJnNEMniUZB0OK7XfzvmV9kS4JHo2jbhI2TA5LiYH1TFNVyxqvBtrNTwxOR6C0M5+GQJ8UNV8PDjp53Hi5M0M/ZinRdMt7ARvt/NVjA1FL/SvBrP0ggGeiFa939SdJCb+LAbeFreXG41mW7qjtlreruRTQYSvOPu4KFfMzLB2xscdsxoiCbimLmvVAiDIAHiKjEEYgDm1VlWCwPG5604BkpIJmJg+L96jppJvwg8vad2qVrfcn97WtdQtt9bVJ5/EanRK8PjrZzUfqfF3wKVeX7aHxKMufuJJPp+K6j0KwmYQyC8pqJABQAgUj5MLyDhwAMwDZBk26SdwTO14J6nVThKbv9gvzLzCi690M+ELh/PPnpXSzz07c9Y1LtN1uuI9nMdFc5/0c1HXCsGvnX9p9uyXzk4S5O1S1Ja9NgIEAkWeKbfWcIy0JlWblWSsld4upx7DcEPIn6In583yGpvFYmPYak+y1uGIOc2cnqhJq8Sx/uVTFRqDwWCurAyY9Oag0+qeWwFAzHHR7bn5wmkAQoy16NTekhuJHEkEunNUpMxgq4fChrFSYKoRU3im9o+fdAZWeBbRjSbiIkJ7HqWEZ1p4FDPXBH86WiUBu/SiZnSRNQkKdjToRT1Tf7QNndXktifl/NNXvnVw8FvP37ix6RyfIPwL9e8iY4WuOIbxtyxe/MJAvuJdaDRf8HxrEUpcQLfa5gJjTiklA3vvRIR44tH58zxVAR7cogYqQAsgcho6Fx8yqhf1q/Fs5bERZimvRPMh5JCVh2S09EaPgRpjV7o9CyP6E9KSgLTpqS2RETRlOl4wjojaMQ+ewedzBxH/F4TCuK3TM2VjBXv6DuqV+vhd00rUuJuOzw6CEAnaPCrrH7zoaa3uzahR9mdZ3B95oNgjp17Oz+Yiu3F3T4ezFoInDz+TvehLyvw4o5TpK+wnfuIakvpOOa7DFL2L3u6cxQ/ZmfDMI8vy+6FZT7u+UzvBjC6HnZYH07mX/yik4dfM6g2Mc+5Io/IORpWPonlo2e3BQA32Sv56FKtp7RHvuBEr1UGHL6EDJTnwwA9lgr1S7e8HwX4/fIja8PyLWn0vnJXUzr3QJz+9zk3fRKa2p1bKXjtaftJ3a4bcxgbG1vUrL84EIKQuujXXsGDRvmeYnJXbxwCHKCoWo0zA3R438Fu4YVaZAJ7q9AbY9SYhN6AswQovxGmfMMwv1O4mRu5axlQIjSc3dJecg6xONGUlNqehZKDJXkVaK/OVgukkdPNHQK7ZH/WintvSQcWNT+YLn+Wx/yuWqkqTOlymXlHfThHYjq6kwwn69TyMwOMcSLiNy/1pikjxRBz2hiT8ZyaE3PrnttQ9mY+EriICjl5wKi9i4EPx/N6RMA1KblLcC22hMkySm4WqqOdWRIsHI2j2mcRf2mWCy7Byf+o2sxzHmt0T3xFEy+sCiZsUp9xuukqrYSI01z1Bcv8P5raEwHrpnNZfwKQWDFQE/LlWXvtyLMK34hDkJsV90KqZ8vJ7pa8zc6LPkSI4wQU1VX3RC+81IrOBiK8/HjmvHt5JsQJ+vYhAZxxeagbCU2/50Dn2RUi6gFSExXtdMHqoAUCj6UNz9Lx+qvK+d3LOH+Xrc3wjlZQjaXvthe0ZVs8EMjR0omCor40DQSgBFro1m0WQ5Q4eEnvxwsXrTfdGrDCWXzYWDlFElPOAUT7BzOLpToya0kHZqtyNl2GPg1Yrz2pmVAk0HOj1+9k3kN7DiBVK3TyMoUxRo6BLk4wXKr9oNIfQMiB5XHR7qEygj4lzNhzKHURyE1dCvAKIVGMPwhjKSuxcJhhIFYIED0/GgzpTbAyVM5YCSUrIgd3nxE5FikjFl779NpHPK0eUI/k8fqlcCB5SBOiAosb/FThAkFP7yKvkAGgAUO+JVkY9Oafwa54Y8jb+IuECjpQVPiUHAEh+F12axglbPjcMFNU3xe2M+lKsz3RKSgpemqKiQRA0bAnsVivrilL23G18ZLtNU6j2oWrKSgzCfeHagSZ7Nyr8vetFCpLSsg9egKsw+aL67J72yoZVlK5opb2TvygSLC/sVzIOWuDndpppcAgJo5KaGKVGuKH7qoVZV3relcO+q7zNsSjS/foxKXL9rLFpNVw056me3rVzvhlk4aazGxpn39TX/Uax6EYASldAt+coCNQHDZCe+p+2REaII/hL8DCXHNnSAETxq+SBuESKSrjVw1pyNaLYudKAUrcqquAqD5ttMW5ioGK2tjmPgapmvTZdS1jDFScyCk3CDgZtI7a0vmd+aKDClneP9dTCcJaHAoqhDDBTtgRxA1x6zO9KDu/2NMkP/QZ2mbvjAgOVyvwmXogXi/zeyWcg4ElUIyUl0AYBsgBP5bOaJrHYgzcttK4or/nXdvXPd60NC6a67lIjIW+Lcuv2to5QHGpr3xZtcLpQExm3/rOhRhEvfTxd4RnKp0Je3RIKx9QOP6hpYERKTUJHzvFm9hxdfHI6718b6SbJbt60VXBB8klcoHMNXCtXJlM9lEFyQlWRFNLtOXHiVPlIDUulmIcssRJxyM9TUaOMUqJ4QASU7XMTsSzw0ECNdGz1iCdzexHF1vhFQRmY8FNix90ekR4NkV1L5m8hX2jHxCKzvNcIsmnr402abuI9pgbBLzuAf5FxiANImm5bJQjXJNWqSoMwAsa+dkDZ1/CNbnrm2SYzbOCY5hSaAzjRSJvUiZn6TN6sP16tWM1cYAbXrTFt7a/rhJFcSPQKkicjM6ZQfdFjIIot6Ouw4nJVavPFsmq+QZSccjNCIMCpHd0OCWgQM+m6wBGPFTh4fuOv6EnNPMf0t2VMd/LBXqGQ4EmdONVd3TTPNB/Xcb2RC+TkfDKAalwF9OYOIl+HrHVZmdQlT0RmdN4oVgpbuWSxruzx7JLGt4VSWbU/zeNq3hxIQ3sjVMIUbPVqmjzcm6fYQQczUaZvTOPP4lcXGffqXANPX4gZ92yd1ZzpqLPOviKG9OmmM1Hs/fDTGCHTdpDu0sJIk9pM/ku2F5/PdGWTYNfeuWGKhwuVDV5tQJ7PPLan3/cOpPdO0empIbIjQjkAvkPG5viyqLNE3K6ZLfktSie0rLCOLJMjxSKUK7/n27yf0JI9pATmAQDRdtGtaVWCeFCCwv7tHgawiHfEunHlWdK0CkBGk7PyXxM5cu407yzNFY8TIc9kZZxGf8K0uRznjnV97KJri4PBIjSmBKvjZrncHFfBlBLsjcc9zcUpIEguuj27VeB0EwfvVLBbIiOYJGVkEBcFTQ5E0T5PSynxSEkl2GrPzpav2MM2F5DBZFRAghUnhIOIEIl1OYTW44+2AuTcxBU1EKyaflQskcWrhr3KuXRqNimSXFTZm9WEOOnFAcUcPwtAj2zXE7h7+kKqBBmHJFM90guUx0me0cb19F3+OhAOWItrQATAavNakHixCDgqL4BXpEH8J8ntJGP3Q1SwsXiqHCCoi/vI2g9cDeCjPCKPvV8NYTd2D60nzgJHDgBCeXEf/TSJ84nwVRAeGQZ58u8PJ98YQubjj5EZep34C3sJLXDEXTiYmsF6LvpBulYwX885jIzt2fO6flRZBe1fILHCh6SqGLbNYeKpItYv9UsQcFBNnCQlcD7An57wGXpFuv2VIoAq2Pa8iAvIMNE8DBPy+4lndhFOqviiIaU8Q0WGESmDzz9w3/B73w7/4OPD+z8gY0oBqfKKci/6lK/wYs0CENQAJGxjUKrtn1dmcM+/tgz9kP+haxtj2JW8ZPoJ1uluAKKBZwBqZXInzOo1P9L7ZPhr3UuBPhR42ZnVL90KpVAdBGLnIGlU+eUec0qn/gij+FFaASy4dR1U92MQ3/pvi+ParZW0alQZ6yhnF4umoqYs4TwOseW2BlpQpWheOygoRuB4PFO5B39UNuEKxTwa4cQmye2i29MqBPLvep0IPpCRG7E/p9pgxRSMzhn1KKFtpgSQgkMoRQsGXQoY9DjhP0ffe8q27MJLQA1AV71WPRwDLIBEjQyKyJRgrW8jUr2o/xLDyU/3KnOHcB33qVUpLkg2nk/uhL+U9Uihi6wrLJtHEKhVbQ0b1WXLEXR7UNSbbLnducBUDps+4FH5S+R98iv59clBZF/15LbCVRa5/eJgZ0FpwE4YGKawoogf0fGbft9+uiZdPZQukp1fcMRBMH28AejtbLIGnZOzjpIdhVbMRnUbssyzR2wh/ZoBWIIuHYtXbRnrvjRvx1CTNrnOloSQnuhUADbphwflgdzY76F8Y/3SfqdBrCB1PkFNZ1k1VhuVP4YotMT+d6XNWJ+ZgWkfeiVWUQs3pufN2Lj2yLXPh0B0KB60S/nCr3mws9yk11lLw9rQtL9HgU4YtQdTAheRgKG6ssNo3EiBQrpO8gEEZC1yPGjxre0dqIlwSdT2WsdB8XbUEWSUpyzrm84Ozt+n9zv0eEbhv33PL0xUt5/rI9XYL3+lsIasKbzsn3Gp0XwpIEJl6/nZs59fGI8Q0B6iVlaNhNEtBqBJ2d0e1YNrc9+zxWWf/Bh5guyG9GIPQRojvEoh6sAJmBxaMbw+0QJdzpXVlIDT96gJn2g7ozKr8n8g9LxAmCaRDwTytuaqc92B5qUef+C2z2tZvz/rS+mV1v3jvpoetsYY8eGVpMnrKfpsVnfWFLTXL12frsFb+69erJC+RKh4zlytZxhnKmJuKBECBgDSTd0RAmoAEdHHRQ1oQ6vSDbo2UPfXDvaBEwAIHQDERKIgREBMqiMplNvlNaKJTzpQkf7i02g2s6aO+Tm/sflau33NTvht83fURGxup05w0Xxdocu7Oqa93WZz16sdr5a7i+m+QU71cNxT2clCerbzNVUVARifWk0oURlcZ/LZ14uM5oEH9GPcHu/Gy2S3UcIePA3UmP824RpQkTH+IAm9ZP8jqRBCKVnpDqfGCI/oD72P/EoO2JYURriNapOYRP22gDtl7hpMfqN8M4hf5QrSA8ipQMf099O5fNu25e5u0285So78Fc5kHnz7NK8LU92uqgHv8gyPKCK17w5y3WIQVXYuVqbQJO+kfRj3Lxf9mnIXXoq9E8W/eAKZ1HFST8bBBgkAjEtVhtjbUv3EgCd/S7SvjOu3K9rTQ92KfsnvXDVHRIfhG3Cgz4BnX1zvP7NorCuLK0ZQOTSPa26DBY769oqyWhWXjVLM4RA51ECn50vjur9GGcV0yOzCCY4ONBiAWmaJmFcClFDD8PowsF4kL6sL69X5/BpkSE0LbyisuUESV9+D1i0vrAVQZS+kT1poCbKH6alEpj3jft5bRejq803pOW6fVg1/bMehntmL+Gwybr+u6yJLvxPgkdDtyFKsR6FEu6SISCcZg4AOoItw+sGHYioaGjD8OZt0KL7jFk+6cRYJUnloTOmhumphZsdeE1zbwILHre7mOw799FiWw+JyXgi4i1ilnKGBNlFsO4/taed30DdsAFwDAVj9UWWivCtiA4bqWv2RV+ufn/z1kKHLZmp5up7MuACW3uUeTC9Osri2QWlYTG8XlGJv92CLIHCrwL52Z1HZvyoZNOlMNywmUC84CFDqnnhL+t8L8/+eWdLtdt+wv3+YtZV7z2w9897TA1LwB74NzaLplYazTNPLztp+q3XV2urVrdbVI/JmOXUf+TBzUtLzeu0m83HZx/MkmcvnXVtqu5b/qrgDkuBgJUbG1xUGMb44SrKktwk9X345mldul2sv6mbTRbTktKAAq2ztnOYOuD7PdE+A3h7xcRH51kgTyjd5idBGxqh+UVbCpYvuD2uz0LzSbFonv6F1PBMgugFkCcDJEx6J6ZdHNP1LmWhJmiwGx3NpNfKWnbI4N2Sgf2HjSIvUa+ZDjFKO37xFU1OdPJs6Tm4m46ovCamV0OOYzOa6Eo1pgL3kJnxSWeDD9Cz05P5Oa3jygtz+quhbHLZ29qvvvrKHKTlw2lNEXaqH9j9O95PxWhZCdcCScNKQIrzUV09PR/N/0h1iRUtahRFnm/RyGMZqJP7CROT1Ik22wXBSPseA5w59ZTFelF+Lru2c5rrLOtdWMp40xuJd45KcuKi9OSROZcoAyfkg+DhuJEyBC0RNcmXNS2IWuM5CZHGjDjT0rdOL+kHL16nmYku9wPTxWKBTWTvLzTPEUJvlmyrFiLWywi9hSX+NTo6M9OYkd7fVazRZomU17GmdYhsvpMN22YAZ/6+lZl2pwWVRdmBvxEGJOFC+5jxNPgyQaZnap4jytPQUQlODH/9buWSA87GYv5UzzlTJnigtirN8C4Ww5gpBR4l6yC9pzjin2xIZudURMLP8ba93hs7YKOpyClvN6LnfS1k9z0+34ghWDFK6mEd0I9AUdD6hnDuIRAhe0BiOe7vhpJJYiZD5lKbE6qc3zGgM7/B6n9A0him5t1UxwWFKebI8MuURB1XZ4JqTugV6icjVjDk7632jHFNKZfnsFRBNKngvf2LEFGTdO2ViCrL88m5a2vTgJV5PnTSchsowmswyBVXfnuMQrvd2V4o5Yqbwm2mAiuZ0PJkIJHEp9veCD3DK2zMF7gvuXJL7s8cS22MfPx+2rQfPd1zvVJ5Xka9LFl1kvYVDru2MghA3SysZMxpaxOtFX45pkSgOqKX3ZkSWwfUtF7jmhixvmO5VZ8QGLN7luC5+uvFo5aljh3M3LevmoL8zPMROX+sTRF+LRrAZKM9qZrr1q44lHZ1s7hYd8JWWNGNZEO35Pw7imUx5rL3CB/T/xgZM2s8OO1wty3xv1yk5hs1COtQbaTwLm83EuNewKA/2PkyEuMv65CeVCMRFPsyNJ1i/CvJ1roArNxLJQxX44y+UsgTjnvkQ3BDfs2/pIcVi9U2NSA9gjYchnV4QZB+60p2LHbT7u3pTS44nxboIOV5yU+BDx6SLjEiokScgZVYs6N4K2CQrUeeaY63L8rp1WjRie4x0FTA9n8cKez+RdqZrYRFQsd2VvNEdAjkRlJWYnxdwfMDay0MMOsMtCJe940GcggAAGx/A0O4QsUU9zSZJLqGb278hCr275Va2Jyq2McC3C6SFHqHu6Va8HRNnd7tXTePiTD1NMzS1oGvzJGbTMZO6rgtpNTOXmPZOL9hpAGE9LNkLQaiLgMTpVSYhzZkmihdzRBuCwl3qH6t1cDumzmk1nbVnCGk817HDWrpdG0xifLsMCW2KMkoqZY8vuMnHoKSyZOZiS1o3j1uqui9yikmezvpM/l4NDrViJckL/g6mu4Yj1NJNQOcVT8sdRCLU+mkMxrszJiBz9uwl6TAYh86w4pMYrDnpUtBBRAaSJvBqvT8xyLeVOICkQgULvVaHhlkmJApJjO2qv5bjB6z3WibFoMoE7jKZxKAArW7z1dPVfpdsTeC2m1edZ8KjdN6rBKcgBJ2PzIE6D/HuFaum3Ndz4BsCk40CAO+XkW2I9lNRIeOu1riNirz3k+CCqegPVtOny8tNDOPWYnOmgECnanw6q1bqSS+4E6H807aLQAAA49QMFMwAjElMkvNYMUzG+fjEBA6XhjVWTyrYhISVJm2lHSdzuX/vmDFU8lnj0R1kGUfNlelYyRbFqW19AoDdEut8sEFnjxILfhNh8svJWVc71rV2yHdxvl3eDIGLcolQ7vjbCW46Q9FvLuFOpcWax3ATBaqxsD4VbKaOMVIiKnaFZPxISAvifc1hye6/msU1BrbXDOXsWF8B2RRL9ebwz6wYUkwzI+OXwYUa43iqAtp0nsacfWjF1bx6CAw7QVlI4xXQcPowkhBjfbo9sTp1f4WHvuQP52EAAjkAd8aZqnnOKDPgPesd+VG51+dy5UCKzQzaapJ8ff0D5O1Ci3IEPZmQiuclLuFMQ4t78eApew5B3hRBcSfNjnrZiXafEj1u87o3ZtwAr5MdK5d0CzaL9aI+V3MNWtnuaI4OnykJnAQg7z0/jl3k223/tZvhxKZOZfIv1aM7qT2OnisFH/a6ajASIcC+howPgSgWAKJCLwD4/smuIeuPe7CXOqohiFke3YF9T65A7niSBnvtIQSpAXzyBOrJwt0Gw8/JrQTAt0+ym6x//EF5nBTBAzctFrQPG9nKL8TeAtC58VP+fwD6FrG+wsvLJ3cOKe4qemEz2Q4V4CTuh2qcxHlvTwtiZl0u1uyeE57JuY3BTEleJVZP7jC7fz/4qV86qgxl/h6FlCpEIgq0+X8iGdfjUinpay286dIiatZW2v4G7NKAGZmhF9iKEwxl5NjuyghkAXyNVh62wWgYkUpZefPE9PD0xDTvZpTt25Q/sHobUMgmn9XJqBLzKWU1Q/+cIFLtWOHEfBA7IHsUA+vHcr3y3glAwAgAf6pKHMed6zVI8rGP4UrApTwL79DKPSL3IeyljZ56jS6P9MLLc0Nx3B2deK1JdiBHTIEPAJfmyDfVSf5BJMP0w/aRHXyHKPQyuu4Y6yZlORfjeHb37gKPOWJYluYJsjNNAIs3kW9omh75j1C6cCcwoqK5dNvCS+W1ed5Ly3IxyUuKP2taOU8xvUJbe6rFNABFwq57TBNEvaX+IPb+AOw/pfnBQ5+nR/s3qUb8zMSjWh92dcoJfjhDVhRPBsqnweCUkP5IuKQIzm/yIgo5bDFxbNQNuB9LufapzhT7qLKy7ilrOD5DdkDXKQn4bKdvpWSumq8k4p68iFOgBZeRpMsi3N3pvBweoLPjjuiA5wM6oORm+e5dx9n1sjtOeWnAMANJ6rMqJSkg3+bICzRyClKdquiWyAhdBCoZ3UwlJYuUIoAy0Cwo/aB7uNcTH7mKK5IJyRj4AOgV3uFho9g7YQWrY+torxNjmP36l3CELVx/IkMgCZF0iWhm/YcRhRjPbC+9cYCcu2dhV/WTICinYwexKmx6Zi5CrWKz/iQ4VxHttvoYRKwqGUceS+LFIiv23VYm953AxI7A6xbJOxGnFHYduTHoG350uHT+mTxVGAA7BSKV+JnAsUq1qDmq09A+naHViNbW4UVoEoa1uZTEy1pLk4NR3gwbQla3I5RPeGCjbWBddFlHvOrrogoAilRAPrRmBQ0ufDw1LfWYMQxcgAvMFcMlZz6oj0k9zFa6LqAOLEdqBqxMOPMV65FcFf7eK8n1mHQRWT8jPv7Gfz5R5netmEtodd9Gf+A66HKcgghuKTTrdJjJbP462nZPiL1CsEG2qUzY4bV6G+Nt1fH2SsVj6QZsj7kErBD1vi3kE1xo09XKbLnZYWDNnlytLWCxpWopDT1eznIWu2tTpWS9FnA1+RDqInEmqY9kBPqcn9ERS85m+ttlC80meApm/NyxtjKxu1LpclSjZI86g/5CnAfO3Ejkn35fA2/3MZU4UWG2G+ys1qJjNXJNyk+oyIlyC2d1Oqwhwrchwq0ELyfjXkqQccokxW60DDNkFH9uMVhK3lcaP4cw9PrpEfgJg89AVxm7c429TGdS7beX9DKwo1HXZhqUTmuH3Kk6dn91lnsaWuROCsX1LtZziIq0bRQ+SBFZLVcydhvQxLO1/mpOCrFKMV8yd6bGbg1j2/XFaJfZG/e3nQ/Gfe1SNnTvVBd9TrCUlU6PFQPpvYP23vxHUu8BP5FlJLXqK0169eFH5QVUZfTfL5eFYrH4nfJ7TrQZP28EKArV3wOvpMFwhcDvRkMo8l0TRWLblL8vrjxLqQcHnapCz8LAVvxWuBMnwbimlRln49UmcVrre3vxgJ667mRI3qID7J87hqZ7YFI5kmDGlToOv5WsMvcBGsWjYR3Hv+sClz7IL6zaUvdkAkfC+09xa493DWPjVsYH9k3g4QOSFODeGbP7SkrFlrbTFCpcnrwlCq47IRxEhFgcyCe1fnibLJ/B+vR13AdydIYq1jAiQKtC54n2Gnd8RlnGMqrsL2xQHH3yy1c6HzpTlFX9YA4Zrp8xgR9j8mks4oGZ38RWfGKbdiPjDc3/dzQ+B8uSdWep9pb/W2EWLRZBOxTb5l1fhwT+tK8Xj+Dk/RAVqgHKAQIU9+Fr77IaQM8wPKXT04NrbsBJRY+/KW9i9zb+ORvxty0fo6j4CqqeuPHOicF5r1y3Mm9ijvJS+2Y+QTn5MoYAiI6LHNC0gqzq7KSrHnUcPoK6DeLFIg77YUt30aNQfhxYDX96wmeIufgPg5/A8PunCxcIwuvFPpDEAvxt0rZT/dgiJQC4Sar4RKBG4FmNKLGiYGDb8uWD/3hycNH+4JP/wMnR0QO/PP/8LwdsCL2dtk+MnYr42uCD3H1DL/5tEEz2RvJ5T5OS85XPsfwu+yI9JvCgRbXYx8vSVDPunvZTRB+sOmYmZYTY0EFRs163+EwpLCt6C8oVHJ8q3rtIQxGSm5GqcPcGJKrmIpVQVeXXxLItDNLBPhAin28fa5ZqJD/Xs8m/VSo5S6uTK7tqdVcst8u+SI8KVAWdjjLJXoEbq9R0odrgxSkydIl5HUrokXMQKfSVJSiaenz7Inl00Sgm+Qx+WsPCYjbx2KEx1T3JthCdUn9YUVecFhBw0Q97d+QSeyp0FIW9ef2SZjAN2PCo9TXY4g8SGa6+kaOn693Lxgh46gQsutMeLG31h4msPepkfNypekMkedyZnEGV1UrBYtdbhTJj0loHkfr1R+vJ7Gg9r/NxpVgtxRccQXfRVeuoqa+psmgzRpfeadJ9nJqbG6EH5jkFMbyTpLODesS4K9KYRrwdq7KzJ6tNInRlUoLg7CzBfDksFXIko0bi/jx3zmMzNfM7g1uVuURfB0IbT+EaxOTCBj1vni7XnNYlbRJkok5OReOs6tPWWDm3rIgNC3fyZSW0rHvE287RdRSyKNvK2yXXdDj6BiD7apxWlWaX2HnRW7OKjuZT5opEzEcytT1Sox+UCU6Y1doX93WaP1nfQ6E2fURDHUAhXjxOqslnYHMP0dR3TbcTYk7KioVCUQbhh/wBU59wGN3+0oY52nOpKbF+jZ+tuzyxt/TGjlcXULclPh5UcIAWg3KkvGWZT61NLt9t1sie18WD+pW2v+MMmb5IOkpinwFblkZvGgJqPsWimWPKe1KRxUupS1nFg1tIe9BSOGYklQaPQlpZwfAM6ZFTFr4DHDy9WQMs1HrV5xlittPg/Eq0NIL1dfPgyJTpQlsokdN+odm5e05wdJp0AdVgUkoANbWQ2rMRlDu+nfQSTu/HBmXCplmL7oGakwadsDloUYkNylaxKKi0MHvFDqY6m519tElZRe1ks7G7w1Ln2pQmNCHZXpkkXdfXfpli6kWrLGZBS9NMODm1SDgnScBsxLqRpt125nBeTrY/BCZyMu8P5BCHYp0rYP9GFAZXnzSeHAxB/4g0gtdnwsY36g+LIWF2NP+3Qo0ogTIUF5d2vuV4M9KlXd3Sw4fHNcDry8wl61m0KR5mCnGBrrE/bGxud1YGbJCWZTjpkeWMhdOFq6PTp80Bi+Zts6TNZ/XG6dY6LtfBmJp1lJ7tUPmzJAwZ6APwmdj5PL6sR6dJzQnoDb/lo5X9mF5kzPUpUob1ueyMOH7XeKuofIarjcoDSodzzXEnsjxxjYJoEInQ8X3FaJwFFK8I+NyQ3ZWuZDQk4XXIuHQv3KRVK2j/LI6M4mTKLc/uybV4YlBarGzHnc2kBI+AJmr+C4/hpIdkwOa8NMklY/rdrLn8CXgLp0bd9eApSzU+r8wFzztzOVh5L9WQkEtrOOQAiBdDAU6ZvDXF1d8Ut35qcN9RWglW8IEEgGe4l0Y2gEhMXKSjRRI7SYS0RXyBA0l8OUxTTVDfwVczYdf/If2mtybakAvNqBbC2Vx3i7GhH56j6ewKJ2Vwp7pvluyLr3T2BMqnOsHty3HOmUPJC5TLYcKQmsmVW2n7efeYdNmTY3/iLomXmaDezQEOdUvWqCmMbit8vlfdzHKmilDk5YfndHML0svXhAKOC9gnnywzx4w1hmui4aeCjxnM1XZ/dr7KKwmjVRR4I5vl8lWsoWyHUnIjyKBbU2+TyTD8npZNQCGQkdmRhp6Aor9NTk+BtAhhfPAT5Bz8bSZKf/O7bx08dOheGcT+XoXxPHYkp/EjJeocfOPxQcfobgu645ngiGfMBa+TQ+Bd9EMHac/t4L6/yZ1/16YAAGQjTobNYKjhFM6DdYw8S0WGhCamhw9/rBzJ5YrDf3l4+J97vIhq4oJsnlBOYXWwjAfBzTgFZogclxRPYYQDmGJ8q1bivzl+nbOgtsfH+sKj04LTG6AEv35u/fnrfL3VEnEn6mKn+Wd/1RH31DxkBznLsS67lVf28+18ux03eCxmjyHBdY4DYzxT/Ah/Gwgn1cpNarmXjPU+0rUrlbNX4m+KfjluWq6sRji7r5gSzEJPs7eyCXFP0Yu8iig7mz8E4eAwkDeAT5ftQCbCE5VmKCAfZlQRpCKC2VR1R0GzYmVBAiQ078dJqA6EoZZgZ1IcBPcrl4fgRBf3E4hb7dN6/0x8hn5ItEvVxUNksF4G1gJwItVQlhGoFCXxE0RgcBH/Pc5t5VucH5QvH8xF8LcblC+Gcflo4Y9hsHlUeQkvugEUrxN/JNRIuDbN5xU/wirsTz6Lbjl5trwnt5V79G0nd2SgDjFkrI7yg6qk1U7ldvl9WdXe3ZTV1tKd3TetvRoAGZw00u/GJTVzsPqF6Pw3Kj34mtEHrJ/SluoWJKWRudj2dAaWjFVSh1X00r8TgcQ8A416Er3DgqxMtV0+nH1Zs3nZ7FmXt03NcwxpTujoWiGxwjJonbK1aZhvIGvOpZ4ghkxzfHr+C9bEys7mtNv12a5+36HE4OMAFOIA+AgIPDtJTPJSiIyRD//jH8OyckR2z+n2h0/flfuzZax9U2dffy4dD4DzGI+p39fA5+Ujsl0hI9ymtNVcuqh+Gtown23jNdleMq9YAkhzcRKdnxQrsYovM0EGRyvypi/XhmskhJrygcT6wueDtVH581/4eZbTZ3Pa6nu7z52uxsmcKigkaclOA/elov2K4I+yopfLYtnE39KPnSLoDMxeoi6zEKGbNUeTTw+ZTaK4XeoZb1PqJWmCYdCmR1H97Yez2dboEitIV+RHQUV0IFDR28Un9YZYwfyFxJcdQjWsn0XAdtJA3sEpY4EqNAkg5MI29Ett1ebNUTns/AIKVdSRK5QUGwl9kRQlXtOM0qRQNJ2DYAz5f5sH3sVrZXRtjWAU4pLoLI4brhEb1dGjhw9gqnWyrFObdWTicqMABIz4DuwlO8C6kgvCATWmmoZLKhnMlwwyYiYx/nxrmpG82atT+7lKQy5540eDNoep1GtlagL1ZClcRYwmZ2WlpcQS8VaoCpp15603lBgM+hde4HzxMmA9ZxJJ4JgTxAJYIpoSXaLa/bYfxWMYvwDqSnRlJa3T0cqCUEbHCCAA4eBQsC48qu+wJTKSI5xzVAZl7fMpjhZntuRG6kYCo1nvk8c6aApKFP6W8jZqV3uerX3wQcJftCu/cEO6yfuwl7wNVpHpKFsa69NxHiZ9k02qlW7jAC4iG2cFwrXhBZ7ZgMGmPBAHZshToOe4HG0lYTavrwvoIC1krUL6NArk8LZRSU/C6EkG2srZ3WlYDitwheIboQEoOhtKD0urgLSXLsQUec+CJRli5oVWp9Pq2qHjCFmIdRtMrXwpHCLfQhVYqSTobsGiw8IVLtF1JOvabcFO6J9Hhkqdcaer3tlWJzSrWMbi+bYjESAAWMSzyMdGGpnFVhK3zL3w72/rvwAU/23cqXd+HRYJMTH64IOkmPA3xpiEGvAYPOVQnGSEmGxpbj6G1HRSe9ZGHilCJwXYrBG4tHbhnzdzW/5a+jZkwEGvH5Ds8RwgPrkLojaNxPWlllxzOOOstFlsFsZmYk2B6VQAri/X3vQwQYOBMWkqI9oq2vt/AlYwr9sgXc3P5ho3X8HNMO932qqNzygPrgipxbyGIsBcrVMD5XEJkKCWVrzOUtei6KaQicVNmmq1znc8GA4ftLfDgEXNVwc0PbjaQC0Wf+fChd+5GAUDMU5qI+OypGPXyI/mj5J43aNRMp4BBCMAIeQdcAYi1IzFIen4hIzf/fxJx1+VHQdqE7lUv9W7qq9hLR5R+NN6jpW/Cd7QEb+ZdO8MtCGd8obTDrE+O/Ip+ycZByukJEYXBSctGIkxW2ZiR9vOJ95JCl1XLHHDNs+oo66MixnGm8Dg1nNM0jujYhaXddcDlIOvI9ZcsCC2LC8RWCU0pD4b5uJo2GpfTEk6rh4hGkofAyXft5aMQaUkNbEQozc5J2zbSExr9T+M5/m3chhQxipeXFsVOOXK88Y+AN/yGWpUP+ksLshb8JuDVKaG7FzSGsVSZeuZXsNA+YCu+Arha7M9bOdQUx13if/N3rBPVL2eU+602isCPZLUo1ANrg90KDgzGAFiWVDHPB0sJUfPEIWq9JxtomGZG/XTot/72WjpvbaAmDkW0xIlXx1Gs+bDBzsPlShvOnpDvR3b3ulJKw42a1UjBwhOAFIauHPzHIrIOXGp8vkCnLPINV6HcyxS8Tj+RMZBDxwkoRuAMRZf7OYjL7wUN83HKiyIM1g2UAvifMPYUEdF0Y3Giy7R6RRdS7j6kigu1VG8ATFXb+Aj0sVxlzxKQkxte/v4mLdoZSRJIxutFmsSHKoUHHFlqranVnI19NDSQM3ZxBxBNMrlBsHaCGIL2QWQP26FY4welGmwwTB6/ZJRfKuaCTCgKIpT2p/Ez/DRSexWlHXugLNb/CqgAleClVOdO42VwOZpKbCV3X6wVs2Ip+17w1olu3tI7lnDCzmn4wNXmjWRlHgZ/w5idUQCCcsCzVFDNWnAcTRNImiIFigfGU9Y5fRa82n+ykjhQ9kEfmA8BgeCQrCh2ayEXBKNSsRYNuLWcSWemfSi0+OdhbK4Wzg+nGi/HgLeySl3HkDCi7oKvxmkp/K+zjRYonwxgDLoucucevlbd/4FJLypq+h/XxnCQ2jAABmT1sEeWii+R851KPfjZqBY3oo2bCe7weYDwFO0KV/+0lkx8O+brS5bQx3bxFWVynF61oS22G22tLvQFCC6vGSkPHFrxAxAwIoG9EA7wQRhLY0wweRsrIuNL+BLhrXfPP9X24w7erUj00U3kvDbDQ05ukPnw7aQtyxU0Qb4vqa+JtzVkAteH2zkjMfbNEbNcHre5qFJ2K27QAVOAPJ+2NomLVgAMFOXX0HNXMJKNWTslCwpnGiHSgsrt9T3cAW2zZvZWvmAaPoh1KK6QEgjFMYikX/bVbIENykvAqVfSE2Z3q2g+PSssn5QmRym2ZcIlqnZu/VkZ1srxCAFrTyYJuJMdSXkP5fTpoq3zFdQLp/VRNq2ikNNAjjBPLcWXDyZ5GqnmtOssXlb0aw1yiGSVQz4guBTRw8FfqxfYNkF+UGcC7XaBcc9r55nM8+Ci9RvBlPUNGcJeuCy3GF8ZTrMkjfADpwvX8pZzX+tiIpJPCZh1m16cwmT0807a5Myj1knQ6Zsmm5T3/7YuNQKRoNt5SQbYLWJMKuxeac3gbTQETmYigABL+qwg7wBVeGCEe4V1yjZAoIYWcpng3Z7yJKspfRPvF2p9ffZH0cCq2EJ93F6E47WRKzWSE1IMkD3Ll3EFmovl1ss2Sg/pqXPAaBIYNcSYEQq2qjOvS8n/6PsJXcpd+EmAFXNQC9aIVBuNr7pwi8Uh2Ip+KoV4UH4YtKDV4uuBNfLfC35izV+g8tgcDJtHrtC1LGkL5qzRX3JeovPZPJZ4u6SSOa7JZst5oZjNTUxL+z3w0anXu98xW1wqIEUI06dzhlh2SxJVmAYMd5nEG3YQ97WKVKEe1EJF5jNQ8eQtYTs9qA1FaC1ikRwh6IJJPHQ4ZQ+fWOXPmItIBwMqppP4jyitbnpVoxk62N8ZQiDIPyIzyhoMDgTznUCGY/PeVPKRjDCzuLJCbj5LiO95HQBR4CgRbgIN0nqjEhW/QqksngCE7ShQn22bsN+uV++eALbcYOn0gz3278NMxQH6OLuCvEy3ASB96cRPWax9TXLCgQlfHaGSx4pOqgYiU52hKfWYqHGSIOWUx6XLPVIFet73LgyLW4MHBzK47EQMVwWHbM+kxfKxeHB/k2FjIC6GVSrbPGxXRDlDh/lolZOekEo735nL6KuOByqbxzb+lcnRpppjHzBoz9NnTJNwegrMRdfd8M55CbBQrQvofNtd7MTEpBDgrDNzPznv5rdP1DOfX951qcs6rI3WDlUurknyLt18Pg+CBlTl/qKt/+s6uTAVFtHFSnhKk5nivvJStNmNK/ildx3ch7vwom9R0oC1WEOcD/F+5hrsHT5a3PaeaHk8HhBjQNze3cUORBpXU2p2QB1JJB+1GS0TPkvp4U0+gZTfx2lvaj3c/i2efWFjCtqozpbh1z4plgPzrvkhfvzoABh2/27wAcizDRWacY5hy9vgHL6NYjtyQFJoKrFxNt35apishJV79h70VYQoBFm1EBXgRN9zai7hypOZ/LRT7g4PUJ3PglbmEY/hOul/fLdBrM5C5ZL/JHlqwZTVMFRrG1VZFw9dGOk6ggO9zf6y0sSOsnDuQ3/yFJXlxkS0e1TiXg76c6PGheRm+kfxgC161B+l/bwuOHI+OigxCDwUajcmHwiEKB4DR4rvgwUwMQlOTymVN4sAYIaJmAPMkAdIirVE1tfc/xNyhaS0iSX5LILyXXaT7l+H2ig4KmHo4l7/FowDDmYakALrYQqAKYzjbIicP/ApT2ZhlImV43FErRyxck1q09ecufk6jUnV0QQnMUGmM7G2PMRE/ihCVu8adai0eTEf5D/RqwmDRe9QIPm4/h9iFfO27rlPNuRy7dwM8vYNAEmGlneJOpJuRo1PpJzRwjLpdJ4sQGosZsFddlAp97IZDab3r9E06YxvlFaoOTLNjOfScW4LMtauVgqw6dsalMdTQtJNVlndGZrmpW/bIwczWjqzL+sbylmXcxmrtelEoHWPhpBaCo2gGqmaeyaUKiCIhpxKuo47VPVOc+73nS3lWW6R85stk1MW2tkxiXOlvp962KZ0ogz3jyz0/i1CirgAUiajIEGtMCCC4BpUiW5KJdkD6FWJTIcFVsP5W6t3l59l6IP4G9rjBO6G3FTSpVQS7kfVL7ZnJMOpVRJfK1d+aAdX9mv+8Lw7YVb+Z+Gc+1eULsa7kEmyfh1FIVW6ARgPJOMpPlTL44i8kJPlAKSDCSxRwZJIe/wm0x+h11Iov/Pt/ZMpWUAdhJ/eJ5l5zm+x7I9PheyHZeONWyzhZXbkxhpXbtW0ZRoZlVP7RwYUqk5+UrV1aXuG62MjqZTHwrEzgg+WvBpQeWVPSL12+fxYlgNNwprpxfmo6a67e6jNFf0Xcp6BtoiyHgPHHq6pY5UZG6IS5vQ2KOCKOTvBfiAqiGamCq8lhKnXoqASFZTlJISr3ncOyoxdfjwUxB37CnRiNJyFzSmkGwF+LSqISEusya8hd8iQCLKCd5rIi3tOj3M6j4zqSWRz0EGErhKC2k4i0smgDwtSQ2T4RACGNGCP4LaIWnwG0bi27bFkb4R+emnSCqQzU8xyWGJTSP1f5gRKvC1+goAJMx3FEXPP/dS3qWq7aQNCZwKVZB0NYs4pk6ly3jRahjGGfp55e0qQCiawGf+fhRE9EtgsKKEn7+qG0teE7jx7JLAk9qY7tW7yuPlZH6HmLjpIefGjc6HNomx7Hm7dgGBwdSStbeIKzIQyg7qlp9k4rio0VPP07nQlJhnf0nD9BFlVZZZV8ls3HQYBBCGir/DHhja6PyiQ0Pz1UKBuyhwXe4/D76F5atRVlo30GRveaAQldBy4VcWLMmqp8xlMBvPOxUjmP1EjRf+9SCGstJ1CjuXTNu0iSqv5EWheA/qgyELnthR/0z56o3hRM+jFZvQUiOBY143ZkSGUj7zsDGTufhBGQ6txGOFZW+AsVQxAafOzFKeMnMAlQkUPJ3yJ9iL29rIOvaItZRZA38n4+CAgNF3MZ8WpSn4PY+UaFhdngbF0bp1O2fMaBrOsq3u8+qjmtdg+F9KPsIxfyD82FW0caHJL5iIX00bgkdspSwh7MFx+B4x2S9SSTz2HpW6exp1RdLePn2BdPZMdhgsqPb7u4lnWs6KUI1/lbwlgra4BBwTOBn1JDcpS8PuBzVlnGYiAGBaafGevLICdPuzlJlAbgYYgPMkJhDzsNrI81Tvp3sjw71R/SkLPQLkqRPUPcirYXoQuPS1DNnvQ68ePaq0fAqAQiNw4CqrwQkLAFBX8W8Qr0Nj9KanrkPU7H2VhoHHxBKz+X3t/9kp5xJ5q5D2p7K1tQukW5YWxVwqxGzUv6nv/qXzrvO4fFFbetDkRvd8d9sp+aKndPoSxNpcOaY2RpyOFgmjwv1w9c3zJdAWcrFUwJFszsUEOaiI2x41L8rbnYsfz+XyjS5T+5Uj7+FYYXoTxR1iJ0yVJTr19yc5Hc01nNm27z6u2zfeWbO0+SHyDrSIHfFPzYw9q1VB90O0sMeSWqLG/B+wAyifNb3bmaqjC35Te0OiIS2X2i8wO7fPrVJOebh8RqLaZNls5vkUkQjkNGXIkSpYo6zBp/kWjBBSfpsnQI7ZvfE2V98QleWrVVLeDBi4wU/oNDprCkWlbHAGR/gi0VSdtly4ioXrKsXDmODBP1kcCkRxRO7G1v+JGYCdBovC0WyQWhhqYVoQMnr7zH6rr4XPeNNoPMAlDO4EI6B/HE6q85983uwMtTLJUFIJxmvVONS5bFRTMehiy6JVjLV2vsoZ94WWGrTUYLRU6ZjySouSCziVnPVoFTJ6qc7EWU1OS7lN5+Zq/A0VVGO0VSqSgZKiFyoB2qhe/BKshxXR7Q/6/9tyzZlHBdWKmc4/9TR9KD7ke+cUHeGE1x81FBxHcXoXXpg3NV1mNj4WpVNFNtcdCZON2HhLFI1vIf1rGJHZL6fgrRqbwQt1tSkUob9Xu1Sh3ZeR9CfcMvES9M0Xzk2fxX4lqNbatkM58eMxGBIIP/CrtB2/U+wT+c/lPYoZfxw7L0+hHYD4A2vRdcApJUKtpQzK5F1KUO23zICWxPD/NZVkt8NoTFlgy//vg5RdOmE27uz9tIt+GPIlGRDawUwYPFJfKMSO3/zWQXP1Sy81bN3acKSaP2KEyw/uGncR/kI5r7wrN7EI7T8uWtKKx6AEgPElD5vUyd24SiGoYMl6eToyLaer8alNtqVKEt9UbkFFIQU0h0BAWGCgthzAA1dJpq1VqwO4CpV3kqvk8N42tv7J2jkWkNaDnxEPrH0DVgHFP9TK0xE0ehpWEUq0YAcJAD0EqWzqWIHw+sZdbw2ZNqtdzd//lMU7rGl3RkhzjvLecld7oNjmNPm0dnPlnDJ7o+/ldypeZrEYtGHuMN/JZVmdrg5W+zqZr/wBNxzJMxF/bpKEOIul9K2tk1+1/9E+vYzciIcAm/zKeC53cGBBN79AQnilC1/EJNbXWo/lFDOGr/t9X0ASxMSc7QaiPnyJ4cAlw0WAwjxwEIITQUtUX88ndvrNalAAGG46b1nn60f3wXg07TFrdP8Jb/Er1xT+jJHqxH6sTXmsDW7yKtf6eO1WRcZUsXvDd3dv16h8Vbg2bVmDrijcQa7I+hGEYZiglklqJE6/exeH8R7l21tuQYey4gd70ILGHmUTYDiC4IoJ69Sbl76TNXSYE1LBGRlZxi4wuUxPWZnf4yzOhXY5NYIXExVna4RIsQEcd3n/yWIpqxGMuBAXTbz02Vvl66tvnhV6af2GORO4zuE2uenXRjLdk4oABTPEyBf4CFjADwkAKW6AkqyxszSLTRtxHoI8Y+/w32csEicCPxSEIT/Z2nq82rooDmvZsN0etnJdsKsT00PS2cVl7Txf0ti+basrkjxS9veVkSytqItw1O6oKybjim7IilasK9ijTkBYWZRAkbLgAGDNqZQRTy1/uZQkjmjoo1rckklfIxb1Ubu5jNGFrLVsQ/bwnfE29rbaaidQmFeh+8LRY9oW1oBkYNaj5Swe2swAUJCK95ASGpc3qakRTWIy6tZxCEAm9AUe3agGae+W5ebjGPXHdqrJjTsjBgaJxkdGTimjo/jxIxk9ID+UpK4IH9uflR7fqAxfT5SC5i1EKJxWvAcPkI7nxY+AL1Aj4YN/fyvJNQKmdwBY2rbWzuBr49m7XBO6gQa5Iw+bxMHI9liOUbBDpSculeCup9sCINAGQMrIOFCIjjEbDEOIiodReU1ySTSmoYPQ6NsdJp14ITuD2GK9Sn1LS7icRm+XDHYrDxBHIphhHDWMR4fdkkuPl+YGu0VntoUS1m26IXNCIZxbUkO41N8YUJjCsFWcEJPWYDICJeCDKHGS2vEzc3G1kJWEuSyjy/ramPFppW15a0veBn+/8p/7OF0ZGkn+67WqaYktAI0Lleocdi6Kb+35AuIjP1Tt2vgYqbr1v+Wk06ehCUX6zwhuPnSc93/oGfxHDny3XWXl9COM4x1A676Kx0kpGZ/CS5ygyLne9STB+L06hX8qFfiV4nsrdXZzvYkN6NbeiFt8dX7tALs30nkdPBh7Kqad+7eeczlheh/xHVz8nQvNzHktvWdB1nbxbipKuCFv/Wl4jShzZ2Vnl8jlcnc2ZZmSFovsbQyezI2Sxd+bU4YIcaPdg8wjY6ymUYs+Qwsy72ukif9WH+RD35CcxbJD7Rse7lrp+/e63+CYmNg2sZGx29hkuxRijbwcmPQHm9Sj53LLB9NTkCWCk6HaMFLYq9RRxOLy8AcDm2Vy0T9PnoTk7TyLCs6AMIB07aKyVU7sEpBEFYI7CkVDvgHZuwlx2KscTq3bstpjTFUZIXMoMZqrfKwpGEi4UsaqCvpiSYXaVqOprrRYzFa9cKq0ukStqS6xWLV6nanCZjN4dVUVCgFCTgo6U6kQyg49nYO6LhAB/Ttp/srgCSXYunAIpnnolZfNj/eQvaBW2H8mCy1Gyc3L05FUIA1/xW8WQOPWll9JxvEFOhc9/071zJX3p/emc33S2yIMkz49771ph41maPgJkkt8CAE5/3nAhGTUnoBsC/EWr0pbuBBiFstjTFmuu8EzC8VJDvSNztLLE6n5uiDgI8/B7/RyX1pr3wKe66b61aB/lSPMKXqRgQw1AFKo58Vv53WeZZyLOFNAikmcpM6aCdDcFkFX9MI3vo+p19fJsvNddbLcsIoOeUI+FzlRWgNI1UO3uH6yJD2jeP4in4LfagOO81K21jrrrGmetQQ3Z+4OcwH9Xt3KrVb7rRXhWPc4AsqsxxP4kMGi+j6DFTpZtuFs17lQS7OdDg/Tlzt3VgVh9U5ng56mAHWJgU01qEvxy0ZBA1aIQDsAsqJAPsEF8YbPJbb5vREX3tM6cpPIzqtVVXp9vbG83Fj/swL8XnTeBx98ppwJNkWCJMnwXcvq/nPuhwEVuMEichXZ85S69CkuluCHWZHOZUTJiAnJG3Vvhjb/jRgcweD0iCcKp+4abhdZp7yLqcCFr+HFyr2nVj4q5L9y0hMcHPTuh9McwOayA7R4jLzW5KMMo9Hbg8Xff3/n7iVLbp/C/CIm8mubiI2arsH7cDjlkfpRfTpHFi+wc3hH8DPAY+RDT9R+yUFgjdZrMcA+Cv5S6l3BhQyyARQHpmVuhGP/fw59dYx7oZboFQN79n06RTym6xrSg+MOLzSL6RcD+bMFaR8jHGe7RTdpau4da06KKDQRIV0lvrP+657MCN+WD/VzNKmovfqdAWTd0oFGkPVuDampUHculNYng0uieMUaI3H12bkPjvWeJ1MFFxfliP/emsJ5S72a5nwvZFOg3ZEmqSGBEfWS5eYhgwF+1zvd8zgD';

// Font Jost (SIL OFL 1.1, The Jost Project Authors).
try {
  GlobalFonts.register(zlib.brotliDecompressSync(Buffer.from(FONT_B64, 'base64')), FONT_NAME);
} catch (_) {
  // Kalau sudah terdaftar (hot reload), tidak masalah.
}

// ------------------------------------------------------------------
// Fetch + cache aset URL
// ------------------------------------------------------------------
const MAX_BYTES = 25 * 1024 * 1024;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchBuffer(url, label, retries = 2, timeoutMs = 20000) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; GlobalMLCanvas/2.0; +https://nodejs.org)',
          Accept: 'image/*,*/*;q=0.8'
        }
      });

      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} ${response.statusText || ''}`.trim());
        error.fatal = response.status !== 429 && response.status < 500;
        throw error;
      }

      const declared = Number(response.headers.get('content-length') || 0);
      if (declared > MAX_BYTES) {
        const error = new Error('Ukuran file melebihi batas 25 MB.');
        error.fatal = true;
        throw error;
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length) {
        const error = new Error('Respons kosong.');
        error.fatal = true;
        throw error;
      }
      if (buffer.length > MAX_BYTES) {
        const error = new Error('Ukuran file melebihi batas 25 MB.');
        error.fatal = true;
        throw error;
      }
      return buffer;
    } catch (error) {
      lastError = error;
      if (error.fatal || attempt === retries) break;
      await sleep(350 * (attempt + 1));
    }
  }

  throw new Error(`Gagal mengambil ${label}: ${lastError ? lastError.message : 'tidak diketahui'}`);
}

// ------------------------------------------------------------------
// Utilitas gambar
// ------------------------------------------------------------------
function surface(width, height) {
  const canvas = createCanvas(width, height);
  return { canvas, ctx: canvas.getContext('2d') };
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

function borderColor(data, width, height) {
  const samples = [];
  const add = (x, y) => {
    const i = (y * width + x) * 4;
    samples.push([data[i], data[i + 1], data[i + 2]]);
  };
  for (let x = 0; x < width; x += 3) {
    add(x, 0);
    add(x, height - 1);
  }
  for (let y = 0; y < height; y += 3) {
    add(0, y);
    add(width - 1, y);
  }
  samples.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  return samples[(samples.length / 2) | 0];
}

// Hapus background lewat flood fill dari tepi, lalu trim dan (opsional) feather.
function cutout(image, options = {}) {
  const tolerance = options.tolerance ?? 36;
  const maxSize = options.maxSize || 0;
  const feather = options.feather !== false;
  const width = image.width;
  const height = image.height;
  const { ctx } = surface(width, height);
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, width, height).data;

  const bg = borderColor(data, width, height);
  const alpha = new Uint8ClampedArray(width * height).fill(255);
  const seen = new Uint8Array(width * height);
  const stack = [];
  const toleranceSq = tolerance * tolerance;
  const nearBackground = (i) => {
    const r = data[i * 4] - bg[0];
    const g = data[i * 4 + 1] - bg[1];
    const b = data[i * 4 + 2] - bg[2];
    return r * r + g * g + b * b <= toleranceSq;
  };

  for (let x = 0; x < width; x++) stack.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) stack.push(y * width, y * width + width - 1);

  while (stack.length) {
    const i = stack.pop();
    if (seen[i]) continue;
    seen[i] = 1;
    if (!nearBackground(i)) continue;
    alpha[i] = 0;
    const x = i % width;
    const y = (i / width) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < width - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - width);
    if (y < height - 1) stack.push(i + width);
  }

  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) throw new Error('Gambar badge kosong setelah background removal.');

  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const outW = maxX - minX + 1;
  const outH = maxY - minY + 1;

  let finalAlpha = alpha;
  if (feather) {
    const soft = new Uint8ClampedArray(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0, count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              sum += alpha[ny * width + nx];
              count++;
            }
          }
        }
        soft[y * width + x] = Math.round(sum / count);
      }
    }
    finalAlpha = soft;
  }

  let result = createCanvas(outW, outH);
  let resultCtx = result.getContext('2d');
  const imageData = resultCtx.createImageData(outW, outH);
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const si = ((y + minY) * width + (x + minX)) * 4;
      const di = (y * outW + x) * 4;
      imageData.data[di] = data[si];
      imageData.data[di + 1] = data[si + 1];
      imageData.data[di + 2] = data[si + 2];
      imageData.data[di + 3] = finalAlpha[(y + minY) * width + (x + minX)];
    }
  }
  resultCtx.putImageData(imageData, 0, 0);

  if (maxSize && Math.max(outW, outH) > maxSize) {
    const scale = maxSize / Math.max(outW, outH);
    const scaled = createCanvas(Math.round(outW * scale), Math.round(outH * scale));
    const sctx = scaled.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(result, 0, 0, scaled.width, scaled.height);
    result = scaled;
    resultCtx = sctx;
  }

  return result;
}

function dilate(mask, width, height, radius) {
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!mask[y * width + x]) continue;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) out[ny * width + nx] = 1;
        }
      }
    }
  }
  return out;
}

function feather(mask, width, height) {
  const out = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0, count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            sum += mask[ny * width + nx];
            count++;
          }
        }
      }
      out[y * width + x] = Math.round((sum / count) * 255);
    }
  }
  return out;
}

function extractVOrnament(template) {
  const vx = 312, vy = 186, vw = 100, vh = 50;
  const { ctx } = surface(vw, vh);
  ctx.drawImage(template, vx, vy, vw, vh, 0, 0, vw, vh);
  const data = ctx.getImageData(0, 0, vw, vh).data;
  const poly = [
    [318, 209], [330, 197], [343, 193], [360, 205], [377, 193], [390, 197], [404, 210],
    [402, 216], [386, 207], [378, 214], [368, 230], [360, 235], [352, 230], [342, 214],
    [334, 207], [318, 216]
  ];
  let mask = new Uint8Array(vw * vh);
  for (let y = 0; y < vh; y++) {
    for (let x = 0; x < vw; x++) {
      if (!pointInPoly(x + vx, y + vy, poly)) continue;
      const i = (y * vw + x) * 4;
      const luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (luma > 91) mask[y * vw + x] = 1;
    }
  }
  mask = dilate(mask, vw, vh, 2);
  const alpha = feather(mask, vw, vh);

  let minX = vw, minY = vh, maxX = -1, maxY = -1;
  for (let y = 0; y < vh; y++) {
    for (let x = 0; x < vw; x++) {
      if (alpha[y * vw + x] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const outW = maxX - minX + 1;
  const outH = maxY - minY + 1;
  const { canvas, ctx: outCtx } = surface(outW, outH);
  const imageData = outCtx.createImageData(outW, outH);
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const si = ((y + minY) * vw + (x + minX)) * 4;
      const di = (y * outW + x) * 4;
      imageData.data[di] = data[si];
      imageData.data[di + 1] = data[si + 1];
      imageData.data[di + 2] = data[si + 2];
      imageData.data[di + 3] = alpha[(y + minY) * vw + (x + minX)];
    }
  }
  outCtx.putImageData(imageData, 0, 0);
  return { canvas, x: vx + minX, y: vy + minY };
}

function cleanVertical(ctx, data, x0, y0, width, y1) {
  for (let x = x0; x < x0 + width; x++) {
    const ti = (y0 * WIDTH + x) * 4;
    const bi = (y1 * WIDTH + x) * 4;
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0 || 1);
      const r = Math.round(data[ti] * (1 - t) + data[bi] * t);
      const g = Math.round(data[ti + 1] * (1 - t) + data[bi + 1] * t);
      const b = Math.round(data[ti + 2] * (1 - t) + data[bi + 2] * t);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function buildOverlay(template) {
  const { canvas, ctx } = surface(WIDTH, HEIGHT);
  ctx.drawImage(template, 0, 0);
  const source = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;

  // Lubang foto transparan.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.moveTo(PHOTO_WINDOW[0][0], PHOTO_WINDOW[0][1]);
  for (const [x, y] of PHOTO_WINDOW.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.restore();

  const ornament = extractVOrnament(template);
  ctx.drawImage(ornament.canvas, ornament.x, ornament.y);

  cleanVertical(ctx, source, 150, 1040, 415, 1126);

  return canvas;
}

let templatePromise = null;
let badgePromise = null;
const rankPromises = new Map();

function getTemplateOverlay() {
  if (!templatePromise) {
    templatePromise = (async () => {
      const buffer = await fetchBuffer(TEMPLATE_URL, 'template global MLBB');
      const image = await loadImage(buffer);
      if (image.width !== WIDTH || image.height !== HEIGHT) {
        throw new Error(`Ukuran template tidak sesuai: ${image.width}x${image.height}.`);
      }
      return buildOverlay(image);
    })();
  }
  return templatePromise;
}

function getGlobalBadge() {
  if (!badgePromise) {
    badgePromise = (async () => {
      const buffer = await fetchBuffer(GLOBAL_BADGE_URL, 'badge global');
      const image = await loadImage(buffer);
      return cutout(image, { tolerance: 20, feather: true });
    })();
  }
  return badgePromise;
}

function getRankSprite(rank) {
  if (!rankPromises.has(rank)) {
    rankPromises.set(rank, (async () => {
      const buffer = await fetchBuffer(RANK_URLS[rank], `badge rank ${rank}`);
      const image = await loadImage(buffer);
      return cutout(image, {
        tolerance: rank === 'glory' ? 30 : 38,
        maxSize: 256,
        feather: false
      });
    })());
  }
  return rankPromises.get(rank);
}

// ------------------------------------------------------------------
// Input helpers
// ------------------------------------------------------------------
function normalizeRank(value) {
  if (value === undefined || value === null) return null;
  const key = String(value).trim().toLowerCase();
  if (!key) return null;
  const rank = RANK_ALIASES[key];
  if (!rank) {
    throw new Error(`Rank tidak dikenal: "${value}". Pilih mythic, honor, glory, atau immortal/imo.`);
  }
  return rank;
}

function autoRank(globalNo) {
  if (globalNo <= 10) return 'immortal';
  if (globalNo <= 100) return 'glory';
  if (globalNo <= 500) return 'honor';
  return 'mythic';
}

function toInteger(value, label, min = 0) {
  if (value === undefined || value === null || value === '') {
    throw new Error(`${label} wajib diisi.`);
  }
  const raw = typeof value === 'string' ? value.replace(/[,\s]/g, '') : value;
  const number = Number(raw);
  if (!Number.isFinite(number) || !Number.isInteger(number) || number < min) {
    throw new Error(`${label} harus bilangan bulat >= ${min}.`);
  }
  return number;
}

function parseGlobalMLInput(input) {
  if (typeof input !== 'string' || !input.includes('|')) {
    throw new Error('Format salah. Gunakan: "foto|Username|angka|rank|total_game|total_mcl[|output.png]"');
  }

  const parts = input.split('|').map((part) => part.trim());
  if (parts.length < 5) {
    throw new Error('Field kurang. Minimal: "foto|Username|angka|total_game|total_mcl".');
  }

  const photo = parts[0];
  const name = parts[1];
  if (!photo) throw new Error('Field foto wajib diisi (path, URL, data URL, atau Buffer).');
  if (!name) throw new Error('Nama/Username wajib diisi.');

  let rank = null;
  let gameRaw;
  let mclRaw;
  let output = null;

  const rankField = parts[3];
  if (rankField !== '' && /^\d+$/.test(rankField)) {
    
    gameRaw = parts[3];
    mclRaw = parts[4];
    output = parts[5] || null;
  } else {
  
    rank = normalizeRank(rankField);
    gameRaw = parts[4];
    mclRaw = parts[5];
    output = parts[6] || null;
  }

  return {
    photo,
    name,
    globalNo: toInteger(parts[2], 'Angka global', 1),
    rank,
    gameMatches: toInteger(gameRaw, 'Total pertandingan game', 0),
    mclMatches: toInteger(mclRaw, 'Total pertandingan MCL', 0),
    output
  };
}

// ------------------------------------------------------------------
// Foto: lokal / URL / data URL / Buffer
// ------------------------------------------------------------------
async function loadPhoto(input) {
  if (Buffer.isBuffer(input) || input instanceof Uint8Array) {
    return loadImage(Buffer.from(input));
  }
  if (typeof input !== 'string' || !input.trim()) {
    throw new Error('Field foto wajib diisi.');
  }

  const source = input.trim();
  let buffer;

  if (source.startsWith('data:')) {
    const match = source.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);
    if (!match) throw new Error('Data URL foto tidak valid.');
    buffer = match[2]
      ? Buffer.from(match[3], 'base64')
      : Buffer.from(decodeURIComponent(match[3]), 'binary');
  } else if (/^https?:\/\//i.test(source)) {
    buffer = await fetchBuffer(source, 'foto');
  } else {
    const filePath = source.startsWith('file://') ? new URL(source) : path.resolve(source);
    try {
      buffer = await fsp.readFile(filePath);
    } catch (error) {
      throw new Error(`File foto tidak bisa dibaca: ${error.message}`);
    }
  }

  try {
    return await loadImage(buffer);
  } catch (_) {
    throw new Error('Foto bukan gambar yang valid (gunakan JPG, PNG, atau WebP).');
  }
}

// ------------------------------------------------------------------
// Gambar
// ------------------------------------------------------------------
function clipPhotoWindow(ctx) {
  ctx.beginPath();
  ctx.moveTo(PHOTO_WINDOW[0][0], PHOTO_WINDOW[0][1]);
  for (const [x, y] of PHOTO_WINDOW.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
}

function drawPhoto(ctx, image, box, focusX = 0.5, focusY = 0.35) {
  const scale = Math.max(box.w / image.width, box.h / image.height);
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    box.x + (box.w - drawW) * focusX,
    box.y + (box.h - drawH) * focusY,
    drawW,
    drawH
  );
}

function drawPhotoGradients(ctx) {
  ctx.save();
  clipPhotoWindow(ctx);
  ctx.clip();

  // Gradient hitam atas.
  let gradient = ctx.createLinearGradient(0, 220, 0, 400);
  gradient.addColorStop(0, 'rgba(0,0,0,.58)');
  gradient.addColorStop(0.35, 'rgba(0,0,0,.28)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(150, 215, 420, 190);

  // Gradient hitam bawah.
  gradient = ctx.createLinearGradient(0, 620, 0, 940);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(0.45, 'rgba(0,0,0,.28)');
  gradient.addColorStop(0.75, 'rgba(0,0,0,.62)');
  gradient.addColorStop(1, 'rgba(0,0,0,.92)');
  ctx.fillStyle = gradient;
  ctx.fillRect(150, 610, 420, 335);

  ctx.restore();
}

function fitText(ctx, text, maxWidth, baseSize, letterSpacing = '0px', minSize = 12) {
  let size = baseSize;
  ctx.letterSpacing = letterSpacing;
  ctx.font = `${size}px ${FONT_NAME}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 0.5;
    ctx.font = `${size}px ${FONT_NAME}`;
  }
  return size;
}

function drawTexts(ctx, name, globalNo, gameMatches, mclMatches) {
  const gameExp = Math.round(gameMatches * 8.8064516);
  const mclExp = Math.round(mclMatches * 17.105263);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Nama
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,.72)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 1;
  const nameSize = fitText(ctx, name, 340, 36, '1.2px');
  ctx.font = `${nameSize}px ${FONT_NAME}`;
  ctx.letterSpacing = nameSize === 36 ? '1.2px' : '0px';
  ctx.fillText(name, 360, 784.5);
  ctx.restore();

  // Global No. dengan tint kuning tipis.
  ctx.save();
  const globalText = `Global No. ${globalNo}`;
  const globalSize = fitText(ctx, globalText, 330, 36, '-0.35px');
  ctx.font = `${globalSize}px ${FONT_NAME}`;
  ctx.letterSpacing = globalSize === 36 ? '-0.35px' : '0px';

  const goldGradient = ctx.createLinearGradient(0, 804, 0, 840);
  goldGradient.addColorStop(0, '#fffdf1');
  goldGradient.addColorStop(1, '#ffd98c');

  ctx.fillStyle = goldGradient;
  ctx.shadowColor = 'rgba(255,200,70,.55)';
  ctx.shadowBlur = 9;
  ctx.fillText(globalText, 365, 829.5);

  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  ctx.fillText(globalText, 365, 829.5);
  ctx.restore();

  // EXP
  ctx.save();
  ctx.font = `39.5px ${FONT_NAME}`;
  ctx.letterSpacing = '0px';

  ctx.shadowColor = 'rgba(90,255,190,.9)';
  ctx.shadowBlur = 17;
  ctx.fillStyle = '#b3ffe2';
  ctx.fillText(`+${gameExp}`, 252, 1082);
  ctx.fillText(`+${mclExp}`, 465, 1082);

  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = '#a8ffd9';
  ctx.fillText(`+${gameExp}`, 252, 1082);
  ctx.fillText(`+${mclExp}`, 465, 1082);
  ctx.restore();

  // Jumlah pertandingan
  ctx.save();
  ctx.fillStyle = '#c7d7e7';
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  const gameText = `${gameMatches} Pertandingan`;
  const mclText = `${mclMatches} Pertandingan`;
  const gameSize = fitText(ctx, gameText, 200, 24, '0.7px');
  const mclSize = fitText(ctx, mclText, 190, 24, '0.7px');
  ctx.letterSpacing = '0.7px';
  ctx.font = `${gameSize}px ${FONT_NAME}`;
  ctx.fillText(gameText, 255.5, 1113);
  ctx.font = `${mclSize}px ${FONT_NAME}`;
  ctx.fillText(mclText, 463.5, 1113);
  ctx.restore();

  return { gameExp, mclExp };
}

function drawRank(ctx, image) {
  const maxW = 82;
  const maxH = 88;
  const centerX = 250;
  const centerY = 989;
  const scale = Math.min(maxW / image.width, maxH / image.height);
  const drawW = image.width * scale;
  const drawH = image.height * scale;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  ctx.drawImage(image, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
  ctx.restore();
}

function drawGlobalBadge(ctx, image) {
  const drawH = 87;
  const drawW = drawH * (image.width / image.height);
  const centerX = 141 + drawW / 2;
  const centerY = 270.5;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 1;
  ctx.drawImage(image, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
  ctx.restore();
}

// ------------------------------------------------------------------
// API utama
// ------------------------------------------------------------------
async function renderGlobalMLWithMeta(options = {}) {
  const photo = options.photo;
  const name = String(options.name ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  if (!photo) throw new Error('Field foto wajib diisi.');
  if (!name) throw new Error('Nama/Username wajib diisi.');

  const globalNo = toInteger(options.globalNo ?? options.no ?? options.angka, 'Angka global', 1);
  const gameMatches = toInteger(
    options.gameMatches ?? options.game ?? options.totalGame,
    'Total pertandingan game',
    0
  );
  const mclMatches = toInteger(
    options.mclMatches ?? options.mcl ?? options.totalMcl,
    'Total pertandingan MCL',
    0
  );

  const requestedRank = normalizeRank(options.rank);
  const rank = requestedRank || autoRank(globalNo);

  const [overlay, badge, rankSprite, photoImage] = await Promise.all([
    getTemplateOverlay(),
    getGlobalBadge(),
    getRankSprite(rank),
    loadPhoto(photo)
  ]);

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  drawPhoto(ctx, photoImage, { x: 155, y: 220, w: 405, h: 720 });
  drawPhotoGradients(ctx);
  ctx.drawImage(overlay, 0, 0);

  const exp = drawTexts(ctx, name, globalNo, gameMatches, mclMatches);
  drawRank(ctx, rankSprite);
  drawGlobalBadge(ctx, badge);

  const format = String(options.format || 'png').toLowerCase();
  const type = format === 'jpg' || format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  const quality = Number.isFinite(options.quality) ? Math.max(1, Math.min(100, options.quality)) : 95;

  return {
    buffer: canvas.toBuffer(type, quality),
    meta: { rank, autoRank: !requestedRank, gameExp: exp.gameExp, mclExp: exp.mclExp, width: WIDTH, height: HEIGHT }
  };
}

// Fungsi utama: langsung mengembalikan Buffer gambar (siap dikirim via HTTP).
async function renderGlobalML(options = {}) {
  return (await renderGlobalMLWithMeta(options)).buffer;
}

async function renderGlobalMLFromString(input, options = {}) {
  return renderGlobalML({ ...parseGlobalMLInput(input), ...options });
}

const generateGlobalML = renderGlobalML;

// ------------------------------------------------------------------
// CLI
// ------------------------------------------------------------------
function usage() {
  console.log(`
Global ML Canvas
----------------
node canvas-globalML.js "<foto>|<username>|<global_no>|<rank>|<total_game>|<total_mcl>[|<output>]"

Rank: mythic | honor | glory | immortal (imo)
Rank opsional; jika kosong dipilih otomatis:
  No. 1-10 Immortal, 11-100 Glory, 101-500 Honor, >500 Mythic.
EXP dihitung otomatis dari jumlah pertandingan (game x8.806, MCL x17.105).
Template, badge global, dan badge rank diambil dari URL; butuh internet.
`.trim());
}

function safeFilename(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'player';
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === '--help' || args[0] === '-h') {
    usage();
    return;
  }

  const input = args[0];
  const parsed = parseGlobalMLInput(input);
  const output = parsed.output || args[1] || `global-ml-${safeFilename(parsed.name)}-${parsed.globalNo}.png`;
  const ext = path.extname(output).toLowerCase();
  const format = ext === '.jpg' || ext === '.jpeg' ? 'jpg' : ext === '.webp' ? 'webp' : 'png';

  const result = await renderGlobalMLWithMeta({ ...parsed, format });
  await fsp.mkdir(path.dirname(path.resolve(output)), { recursive: true });
  await fsp.writeFile(output, result.buffer);

  const rankNote = result.meta.autoRank ? 'otomatis' : 'manual';
  console.log('✅ Canvas Global ML berhasil dibuat');
  console.log(`   Output : ${path.resolve(output)}`);
  console.log(`   Rank   : ${result.meta.rank} (${rankNote})`);
  console.log(`   EXP    : +${result.meta.gameExp} / +${result.meta.mclExp}`);
  console.log(`   Ukuran : ${result.meta.width}x${result.meta.height}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`❌ ${error.message}`);
    if (process.env.DEBUG) console.error(error.stack);
    process.exitCode = 1;
  });
}

module.exports = {
  renderGlobalML,
  renderGlobalMLWithMeta,
  renderGlobalMLFromString,
  generateGlobalML,
  parseGlobalMLInput,
  autoRank,
  RANKS: ['mythic', 'honor', 'glory', 'immortal']
};
