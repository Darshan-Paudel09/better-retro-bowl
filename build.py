"""Joins the small files in src/ into the finished scripts. Run after every edit:  python build.py

  menu.js, qb.js, field.js       what the local Tampermonkey loader reads
  better-retro-bowl.user.js      the one file to publish or install

Each folder in src/ becomes one script. Its files share variables and are joined in name order.
"""
import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPTS = ['menu', 'qb', 'field']      # the order they load in
VERSION = '1.0.2'
REPO = 'https://github.com/Darshan-Paudel09/better-retro-bowl'


def read(*path):
    with io.open(os.path.join(HERE, *path), encoding='utf-8') as f:
        return f.read()


def write(text, *path):
    path = os.path.join(HERE, *path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with io.open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def join(name):
    parts = sorted(p for p in os.listdir(os.path.join(HERE, 'src', name)) if p.endswith('.js'))
    body = ''.join(read('src', name, p) for p in parts)
    return "(function () {\n  'use strict';\n" + body + '})();\n'


def sites():
    lines = [re.sub(r'(^|\s)#.*', '', line).strip() for line in read('sites.txt').splitlines()]
    return [line for line in lines if line]


def main():
    built = {name: join(name) for name in SCRIPTS}
    for name in SCRIPTS:
        write(f'// Made by build.py from src/{name}/. Edit those files, not this one.\n' + built[name], name + '.js')
    header = [
        '// ==UserScript==',
        '// @name         Better Retro Bowl',
        '// @namespace    https://github.com/Darshan-Paudel09',
        f'// @version      {VERSION}',
        '// @description  Unofficial mod for Retro Bowl on the web: new plays, badges, weather, a harder difficulty, longer throws, replays and practice.',
        '// @author       Darshan Paudel',
        '// @license      MIT',
        f'// @homepageURL  {REPO}',
        f'// @supportURL   {REPO}/issues',
        f'// @downloadURL  {REPO}/releases/latest/download/better-retro-bowl.user.js',
        f'// @updateURL    {REPO}/releases/latest/download/better-retro-bowl.user.js',
        *[f'// @match        {site}' for site in sites()],
        '// @run-at       document-idle',
        '// @grant        none',
        '// ==/UserScript==',
    ]
    write('\n'.join(header) + '\n\n' + '\n'.join(built[name] for name in SCRIPTS), 'better-retro-bowl.user.js')
    print('built', ', '.join(name + '.js' for name in SCRIPTS), 'and better-retro-bowl.user.js for', len(sites()), 'site(s)')


if __name__ == '__main__':
    sys.exit(main())
